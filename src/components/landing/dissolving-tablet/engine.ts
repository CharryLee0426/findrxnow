/*
 * DissolvingTablet engine (spec §5): a QUINT tablet fizzing upward into a plume of blue bubbles.
 *
 * Plain imperative 2-D canvas code, independent of React. Performance notes:
 *  - all particle state lives in preallocated typed arrays; the frame loop allocates nothing;
 *  - particles are drawn from one pre-rendered sprite atlas (4 colors × solid/bubble × 3 size buckets) with
 *    drawImage + globalAlpha, so there is no path building or gradient creation per frame;
 *  - the glow and the tablet (with its thickness) are pre-rendered once per resize and blitted;
 *  - the loop measures its own work time and steps the particle count down when the rolling average is over
 *    budget (adaptive quality), writing the average to `canvas.dataset.frameMs` about once a second.
 */

import { createSimplex2D } from "./simplex";

export const TABLET_ANGLE = (-18 * Math.PI) / 180;
/** Design frame of the scene (and of the 1120 × 1280 static export at 2×). */
export const DESIGN_W = 560;
export const DESIGN_H = 640;

/** Fill colors, cycled per spawned particle (spec §5). */
const FILLS = ["#5AA6FF", "#8FD0FF", "#7CF2FF", "#2B7FFF"] as const;
/** Size buckets (CSS px radius) of the sprite atlas. A particle uses the smallest bucket ≥ its radius. */
const BUCKET_R = [2, 4, 7] as const;
const BUCKET_COUNT = BUCKET_R.length;
const SPRITE_ROWS = FILLS.length * 2; // solid + bubble per color

const MAX_DPR = 2;
const BUBBLE_SHARE = 0.15;
const FRONT_SHARE = 0.42;
/** Noise drift amplitude, px/frame (spec: x += noise(x, y, t) * 0.9). */
const DRIFT = 0.9;
const NOISE_SCALE = 1 / 85;
const NOISE_SPEED = 0.22;
const DRIFT_EASE_S = 0.5;
/** Gaussian sigma (px/frame at end of life) of the lateral spread that widens the plume with age. */
const SPREAD_SIGMA = 0.55;
const EDGE_SAMPLES = 160;
const STATS_WINDOW = 60;
const STATS_INTERVAL_MS = 1000;
const ADAPT_WARMUP_MS = 1500;
const MIN_FRAME_GAP_MS = 10;

export type DissolveEngineOptions = {
  particleCount: number;
  /** Same-origin tablet artwork; a procedural tablet is drawn when it is missing, slow or unreadable. */
  tabletSrc?: string;
  /** CSS font-family stack for the procedural tablet's embossed Q. */
  fontFamily?: string;
  /** Adaptive quality never goes below this many particles. */
  minParticles?: number;
  /** Rolling-average work time (ms/frame) above which the particle count steps down. */
  budgetMs?: number;
  /** Called once, after the first frame with the tablet in place has been drawn. */
  onFirstFrame?: () => void;
};

export const HOLD_PAUSED = 1;
export const HOLD_OFFSCREEN = 2;
export const HOLD_HIDDEN = 4;
const HOLD_NOT_READY = 8;
const HOLD_STILL = 16;
const HOLD_NO_SIZE = 32;

export type DissolveEngine = {
  /** Set the canvas' CSS size; the backing store follows devicePixelRatio (capped at 2). */
  resize(cssWidth: number, cssHeight: number): void;
  /** Add or remove one reason for the loop to be stopped (HOLD_PAUSED, HOLD_OFFSCREEN, HOLD_HIDDEN). */
  setHold(reason: number, on: boolean): void;
  /** Draw a single settled frame and never animate (used when reduced motion is on but no static image exists). */
  still(): void;
  destroy(): void;
};

type TabletSource =
  | { kind: "image"; img: HTMLImageElement; nw: number; nh: number; bbox: Box }
  | { kind: "procedural" };

type Box = { x: number; y: number; w: number; h: number };

/** Normalized upper-edge profile of the tablet: (u, v) relative to the tablet center, in units of tablet width. */
type EdgeProfile = { u: Float32Array; v: Float32Array; aspect: number };

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

function ctx2d(c: HTMLCanvasElement, willRead = false): CanvasRenderingContext2D {
  const ctx = c.getContext("2d", willRead ? { willReadFrequently: true } : undefined);
  if (!ctx) throw new Error("2d context unavailable");
  return ctx;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgba(rgb: [number, number, number], a: number, lighten = 0): string {
  const r = Math.round(rgb[0] + (255 - rgb[0]) * lighten);
  const g = Math.round(rgb[1] + (255 - rgb[1]) * lighten);
  const b = Math.round(rgb[2] + (255 - rgb[2]) * lighten);
  return `rgba(${r},${g},${b},${a})`;
}

function loadImage(src: string, timeoutMs: number): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const done = (v: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(v);
    };
    const timer = setTimeout(() => done(null), timeoutMs);
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.decoding = "async";
    img.src = src;
  });
}

/* ------------------------------------------------------------------------------------------------------------ */
/* Tablet artwork                                                                                                */
/* ------------------------------------------------------------------------------------------------------------ */

const SCAN_W = 512;
const ALPHA_SOLID = 150;

/** Rasterize the SVG once to find its opaque body (ignoring soft shadows/padding) and its upper-edge profile. */
function analyzeImage(img: HTMLImageElement): { bbox: Box; edge: EdgeProfile; nw: number; nh: number } | null {
  const nw = img.naturalWidth || 512;
  const nh = img.naturalHeight || 256;
  const sh = Math.max(8, Math.round((SCAN_W * nh) / nw));
  const c = makeCanvas(SCAN_W, sh);
  const ctx = ctx2d(c, true);
  ctx.drawImage(img, 0, 0, SCAN_W, sh);
  const data = ctx.getImageData(0, 0, SCAN_W, sh).data; // throws if tainted → caller falls back
  let minX = SCAN_W;
  let maxX = -1;
  let minY = sh;
  let maxY = -1;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < SCAN_W; x++) {
      if (data[(y * SCAN_W + x) * 4 + 3] >= ALPHA_SOLID) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX - minX < 16 || maxY - minY < 8) return null;
  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const bcx = minX + bw / 2;
  const bcy = minY + bh / 2;
  const u = new Float32Array(EDGE_SAMPLES);
  const v = new Float32Array(EDGE_SAMPLES);
  for (let k = 0; k < EDGE_SAMPLES; k++) {
    const t = 0.03 + (0.94 * k) / (EDGE_SAMPLES - 1);
    const x = Math.min(maxX, Math.max(minX, Math.round(minX + t * (bw - 1))));
    let top = Math.round(bcy);
    for (let y = minY; y <= maxY; y++) {
      if (data[(y * SCAN_W + x) * 4 + 3] >= ALPHA_SOLID) {
        top = y;
        break;
      }
    }
    u[k] = (x + 0.5 - bcx) / bw;
    v[k] = (Math.min(top, bcy) - bcy) / bw;
  }
  // The scan canvas is SCAN_W wide; express the bbox in the image's natural units.
  const k = nw / SCAN_W;
  return {
    bbox: { x: minX * k, y: minY * k, w: bw * k, h: bh * k },
    edge: { u, v, aspect: bh / bw },
    nw,
    nh,
  };
}

/** Analytic upper edge of the procedural rounded oblong (corner radius = 0.48 × height). */
function proceduralEdge(aspect: number): EdgeProfile {
  const u = new Float32Array(EDGE_SAMPLES);
  const v = new Float32Array(EDGE_SAMPLES);
  const h = aspect; // in units of width
  const r = 0.48 * h;
  for (let k = 0; k < EDGE_SAMPLES; k++) {
    const x = -0.47 + (0.94 * k) / (EDGE_SAMPLES - 1);
    const ax = Math.abs(x);
    const straight = 0.5 - r;
    let y = -h / 2;
    if (ax > straight) {
      const dx = ax - straight;
      const dy = Math.sqrt(Math.max(0, r * r - dx * dx));
      y = -h / 2 + (r - dy);
    }
    u[k] = x;
    v[k] = Math.min(0, y);
  }
  return { u, v, aspect: h };
}

/** QUINT tablet mark drawn in code (spec §4): brand-500 oblong, brand-300 top highlight, debossed Q. */
function drawProceduralFace(ctx: CanvasRenderingContext2D, w: number, h: number, fontFamily: string) {
  const r = 0.48 * h;
  const path = new Path2D();
  path.roundRect(0, 0, w, h, r);

  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, "#6CB2FF");
  base.addColorStop(0.16, "#3F90FF");
  base.addColorStop(0.55, "#2B7FFF");
  base.addColorStop(1, "#1A5CD6");
  ctx.fillStyle = base;
  ctx.fill(path);

  ctx.save();
  ctx.clip(path);
  // Top highlight in brand-300 and a soft specular band.
  const hi = ctx.createLinearGradient(0, 0, 0, h * 0.5);
  hi.addColorStop(0, "rgba(143,208,255,0.75)");
  hi.addColorStop(0.45, "rgba(143,208,255,0.18)");
  hi.addColorStop(1, "rgba(143,208,255,0)");
  ctx.fillStyle = hi;
  ctx.fillRect(0, 0, w, h * 0.5);
  const spec = ctx.createRadialGradient(w * 0.34, h * 0.16, 0, w * 0.34, h * 0.16, w * 0.32);
  spec.addColorStop(0, "rgba(255,255,255,0.42)");
  spec.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = spec;
  ctx.fillRect(0, 0, w, h);
  // Shade toward the bottom edge for roundness.
  const lo = ctx.createLinearGradient(0, h * 0.55, 0, h);
  lo.addColorStop(0, "rgba(8,28,92,0)");
  lo.addColorStop(1, "rgba(8,28,92,0.38)");
  ctx.fillStyle = lo;
  ctx.fillRect(0, h * 0.55, w, h * 0.45);

  // Debossed Q in Geist 700, its cap height 55 % of the tablet height, with an 8 % inset shadow.
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `700 100px ${fontFamily}`;
  const capRatio = (ctx.measureText("Q").actualBoundingBoxAscent || 72) / 100;
  const capH = h * 0.55;
  const size = capH / capRatio;
  ctx.font = `700 ${size}px ${fontFamily}`;
  const gx = w / 2;
  const gy = h / 2 + capH / 2;
  const o = Math.max(1, size * 0.08);
  ctx.fillStyle = "rgba(196,230,255,0.42)"; // lower lip catches light
  ctx.fillText("Q", gx, gy + o * 0.55);
  ctx.fillStyle = "rgba(6,24,84,0.62)"; // cavity shadow at the top
  ctx.fillText("Q", gx, gy);
  const qFace = ctx.createLinearGradient(0, gy - capH, 0, gy);
  qFace.addColorStop(0, "#2A74EC");
  qFace.addColorStop(1, "#2B7FFF");
  ctx.fillStyle = qFace;
  ctx.fillText("Q", gx, gy + o * 0.3);
  ctx.restore();

  // Rim: bright upper bevel, darker lower bevel.
  const rim = ctx.createLinearGradient(0, 0, 0, h);
  rim.addColorStop(0, "rgba(220,240,255,0.65)");
  rim.addColorStop(0.45, "rgba(220,240,255,0.06)");
  rim.addColorStop(1, "rgba(4,18,70,0.45)");
  ctx.strokeStyle = rim;
  ctx.lineWidth = Math.max(1, h * 0.022);
  const inset = ctx.lineWidth / 2;
  ctx.beginPath();
  ctx.roundRect(inset, inset, w - inset * 2, h - inset * 2, r - inset);
  ctx.stroke();
}

/* ------------------------------------------------------------------------------------------------------------ */
/* Engine                                                                                                       */
/* ------------------------------------------------------------------------------------------------------------ */

export function createDissolveEngine(canvas: HTMLCanvasElement, options: DissolveEngineOptions): DissolveEngine {
  const ctx = ctx2d(canvas);
  const capacity = Math.max(1, Math.floor(options.particleCount));
  const minParticles = Math.min(capacity, options.minParticles ?? 300);
  const budgetMs = options.budgetMs ?? 3;
  const fontFamily = options.fontFamily || "ui-sans-serif, system-ui, sans-serif";
  const noise = createSimplex2D(5);

  // Particle state (structure of arrays).
  const px = new Float32Array(capacity);
  const py = new Float32Array(capacity);
  const vy = new Float32Array(capacity); // px/frame at 60 fps, negative = up
  const sx = new Float32Array(capacity); // lateral spread, px/frame at end of life
  const life = new Float32Array(capacity); // s
  const age = new Float32Array(capacity); // s
  const r0 = new Float32Array(capacity); // px
  const row = new Uint8Array(capacity); // sprite row = color * 2 + bubble
  const front = new Uint8Array(capacity);
  const alive = new Uint8Array(capacity);
  let target = capacity;
  let colorCursor = 0;

  // Spawn edge in CSS px (world space), with outward normals.
  const edgeX = new Float32Array(EDGE_SAMPLES);
  const edgeY = new Float32Array(EDGE_SAMPLES);
  const edgeNx = new Float32Array(EDGE_SAMPLES);
  const edgeNy = new Float32Array(EDGE_SAMPLES);

  // Sprite atlas lookups (device px).
  const cellX = new Float32Array(BUCKET_COUNT);
  const cellSize = new Float32Array(BUCKET_COUNT);
  let rowPitch = 0;
  let atlas: HTMLCanvasElement | null = null;

  let glow: HTMLCanvasElement | null = null;
  let tabletLayer: HTMLCanvasElement | null = null;
  let tabletDX = 0;
  let tabletDY = 0;

  let cssW = 0;
  let cssH = 0;
  let dpr = 1;
  let devW = 0;
  let devH = 0;
  let frameScale = 1;
  let tabletW = 0;
  let tabletCX = 0;
  let tabletCY = 0;
  let topFade = 1;
  const sideFade = 28;

  let source: TabletSource | null = null;
  let edge: EdgeProfile | null = null;

  let holds = HOLD_NOT_READY | HOLD_NO_SIZE;
  let rafId = 0;
  let lastNow = 0;
  let lastDraw = 0;
  let simTime = 0;
  let destroyed = false;
  let firstFrameSent = false;
  let initialized = false;

  // Stats: rolling window of work times.
  const samples = new Float32Array(STATS_WINDOW);
  let sampleCount = 0;
  let sampleCursor = 0;
  let runningMs = 0;
  let lastStats = 0;

  /* ---------- geometry ---------- */

  /**
   * The scene is composed in a 560 × 640 design frame that is cover-fitted (centered) to the canvas, exactly like
   * the static fallback image (`object-fit: cover`), so the crossfade from image to canvas does not jump.
   */
  function computeLayout() {
    frameScale = Math.max(cssW / DESIGN_W, cssH / DESIGN_H);
    const oy = (cssH - DESIGN_H * frameScale) / 2;
    tabletW = DESIGN_W * 0.5 * frameScale;
    tabletCX = cssW / 2;
    tabletCY = oy + DESIGN_H * 0.72 * frameScale;
    topFade = cssH * 0.24;
  }

  function computeEdge() {
    if (!edge) return;
    const cos = Math.cos(TABLET_ANGLE);
    const sin = Math.sin(TABLET_ANGLE);
    for (let k = 0; k < EDGE_SAMPLES; k++) {
      const lx = edge.u[k] * tabletW;
      const ly = edge.v[k] * tabletW;
      edgeX[k] = tabletCX + lx * cos - ly * sin;
      edgeY[k] = tabletCY + lx * sin + ly * cos;
    }
    for (let k = 0; k < EDGE_SAMPLES; k++) {
      const a = k > 0 ? k - 1 : k;
      const b = k < EDGE_SAMPLES - 1 ? k + 1 : k;
      const tx = edgeX[b] - edgeX[a];
      const ty = edgeY[b] - edgeY[a];
      const len = Math.hypot(tx, ty) || 1;
      // Outward (upward) normal of a left-to-right upper edge.
      edgeNx[k] = ty / len;
      edgeNy[k] = -tx / len;
    }
  }

  /* ---------- pre-rendered layers ---------- */

  function buildAtlas() {
    let x = 0;
    for (let b = 0; b < BUCKET_COUNT; b++) {
      cellX[b] = x;
      cellSize[b] = Math.ceil((BUCKET_R[b] * 2 + 4) * dpr);
      x += cellSize[b];
    }
    rowPitch = cellSize[BUCKET_COUNT - 1];
    const c = makeCanvas(x, rowPitch * SPRITE_ROWS);
    const g = ctx2d(c);
    for (let color = 0; color < FILLS.length; color++) {
      const rgb = hexToRgb(FILLS[color]);
      for (let bubble = 0; bubble < 2; bubble++) {
        const rowIndex = color * 2 + bubble;
        for (let b = 0; b < BUCKET_COUNT; b++) {
          const R = BUCKET_R[b] * dpr;
          const cx = cellX[b] + cellSize[b] / 2;
          const cy = rowIndex * rowPitch + cellSize[b] / 2;
          if (bubble) {
            const fill = g.createRadialGradient(cx, cy, 0, cx, cy, R);
            fill.addColorStop(0, rgba(rgb, 0.16));
            fill.addColorStop(0.7, rgba(rgb, 0.34));
            fill.addColorStop(1, rgba(rgb, 0.7));
            g.fillStyle = fill;
            g.beginPath();
            g.arc(cx, cy, R, 0, Math.PI * 2);
            g.fill();
            g.strokeStyle = "rgba(255,255,255,0.92)";
            g.lineWidth = dpr; // 1 CSS px white rim
            g.beginPath();
            g.arc(cx, cy, Math.max(0.5, R - dpr / 2), 0, Math.PI * 2);
            g.stroke();
            if (BUCKET_R[b] >= 4) {
              g.fillStyle = "rgba(255,255,255,0.75)";
              g.beginPath();
              g.ellipse(cx - R * 0.38, cy - R * 0.4, R * 0.22, R * 0.14, -0.7, 0, Math.PI * 2);
              g.fill();
            }
          } else {
            const halo = g.createRadialGradient(cx, cy, R * 0.6, cx, cy, R + 1.6 * dpr);
            halo.addColorStop(0, rgba(rgb, 0.18));
            halo.addColorStop(1, rgba(rgb, 0));
            g.fillStyle = halo;
            g.fillRect(cx - R - 2 * dpr, cy - R - 2 * dpr, R * 2 + 4 * dpr, R * 2 + 4 * dpr);
            const body = g.createRadialGradient(cx - R * 0.3, cy - R * 0.35, 0, cx, cy, R);
            body.addColorStop(0, rgba(rgb, 0.95, 0.4));
            body.addColorStop(0.6, rgba(rgb, 0.85));
            body.addColorStop(1, rgba(rgb, 0.7));
            g.fillStyle = body;
            g.beginPath();
            g.arc(cx, cy, R, 0, Math.PI * 2);
            g.fill();
          }
        }
      }
    }
    atlas = c;
  }

  function buildGlow() {
    const s = dpr * 0.5;
    const c = makeCanvas(cssW * s, cssH * s);
    const g = ctx2d(c);
    g.scale(s, s);
    // Haze the plume rises through.
    const hx = tabletCX;
    const hy = tabletCY - DESIGN_H * 0.3 * frameScale;
    const ry = DESIGN_H * 0.5 * frameScale;
    const rx = Math.min(DESIGN_W * 0.48 * frameScale, ry * 0.85);
    g.save();
    g.translate(hx, hy);
    g.scale(rx / ry, 1);
    const haze = g.createRadialGradient(0, 0, 0, 0, 0, ry);
    haze.addColorStop(0, "rgba(90,166,255,0.13)");
    haze.addColorStop(0.55, "rgba(43,127,255,0.05)");
    haze.addColorStop(1, "rgba(43,127,255,0)");
    g.fillStyle = haze;
    g.fillRect(-ry, -ry, ry * 2, ry * 2);
    g.restore();
    // Soft radial glow behind the tablet.
    const gr = tabletW * 1.1;
    const tg = g.createRadialGradient(tabletCX, tabletCY, 0, tabletCX, tabletCY, gr);
    tg.addColorStop(0, "rgba(43,127,255,0.5)");
    tg.addColorStop(0.28, "rgba(43,127,255,0.26)");
    tg.addColorStop(0.62, "rgba(43,127,255,0.07)");
    tg.addColorStop(1, "rgba(43,127,255,0)");
    g.fillStyle = tg;
    g.fillRect(tabletCX - gr, tabletCY - gr, gr * 2, gr * 2);
    // Cyan core where the tablet meets the fizz.
    const cr = tabletW * 0.5;
    const ccy = tabletCY - tabletW * 0.12;
    const core = g.createRadialGradient(tabletCX, ccy, 0, tabletCX, ccy, cr);
    core.addColorStop(0, "rgba(124,242,255,0.2)");
    core.addColorStop(1, "rgba(124,242,255,0)");
    g.fillStyle = core;
    g.fillRect(tabletCX - cr, ccy - cr, cr * 2, cr * 2);
    glow = c;
  }

  function buildTablet() {
    if (!source || !edge) return;
    const aspect = edge.aspect;
    const tw = tabletW * dpr; // tablet body width, device px
    const th = tw * aspect;

    // 1. Unrotated face (device px), including any soft shadow the artwork carries.
    let face: HTMLCanvasElement;
    let faceCX: number;
    let faceCY: number;
    if (source.kind === "image") {
      const scale = tw / source.bbox.w; // device px per natural unit
      face = makeCanvas(source.nw * scale, source.nh * scale);
      ctx2d(face).drawImage(source.img, 0, 0, face.width, face.height);
      faceCX = (source.bbox.x + source.bbox.w / 2) * scale;
      faceCY = (source.bbox.y + source.bbox.h / 2) * scale;
    } else {
      face = makeCanvas(tw, th);
      drawProceduralFace(ctx2d(face), face.width, face.height, fontFamily);
      faceCX = face.width / 2;
      faceCY = face.height / 2;
    }

    // 2. Rotated face on a square-ish layer big enough for the rotation, plus room for the thickness below.
    // The SVG artwork carries its own side wall; the procedural face gets one here.
    const depth = source.kind === "procedural" ? Math.max(2, Math.round(th * 0.14)) : 0;
    const reach = Math.hypot(Math.max(faceCX, face.width - faceCX), Math.max(faceCY, face.height - faceCY));
    const size = Math.ceil(reach * 2 + 4);
    const rotated = makeCanvas(size, size);
    const rg = ctx2d(rotated);
    rg.translate(size / 2, size / 2);
    rg.rotate(TABLET_ANGLE);
    rg.drawImage(face, -faceCX, -faceCY);

    if (depth === 0) {
      tabletLayer = rotated;
      tabletDX = Math.round(tabletCX * dpr - size / 2);
      tabletDY = Math.round(tabletCY * dpr - size / 2);
      return;
    }

    // 3. Thickness: a darker silhouette stacked downward, then the face on top.
    const side = makeCanvas(size, size);
    const sg = ctx2d(side);
    sg.drawImage(rotated, 0, 0);
    sg.globalCompositeOperation = "source-in";
    const sideFill = sg.createLinearGradient(size * 0.2, 0, size * 0.8, 0);
    sideFill.addColorStop(0, "#0E3A9A");
    sideFill.addColorStop(0.5, "#1650C4");
    sideFill.addColorStop(1, "#0B2F84");
    sg.fillStyle = sideFill;
    sg.fillRect(0, 0, size, size);

    const layer = makeCanvas(size, size + depth);
    const lg = ctx2d(layer);
    for (let k = depth; k >= 1; k--) lg.drawImage(side, 0, k);
    lg.drawImage(rotated, 0, 0);

    tabletLayer = layer;
    tabletDX = Math.round(tabletCX * dpr - size / 2);
    tabletDY = Math.round(tabletCY * dpr - size / 2);
  }

  /* ---------- particles ---------- */

  function gauss(): number {
    return (Math.random() + Math.random() + Math.random() - 1.5) * 2;
  }

  /** Respawn particle i on the tablet edge; `warm` (0–1) starts it part-way through its life. */
  function spawn(i: number, warm: number) {
    // Centre-weighted position along the upper edge, slightly inside the body so particles emerge from it.
    const u = Math.random() < 0.5 ? (Math.random() + Math.random()) * 0.5 : Math.random();
    const k = Math.min(EDGE_SAMPLES - 1, Math.floor(u * EDGE_SAMPLES));
    const isFront = Math.random() < FRONT_SHARE ? 1 : 0;
    // Sizes and speeds are spec px in the 560 × 640 design frame, scaled with it (1 at the desktop default).
    const fs = frameScale;
    const depth = (isFront ? Math.random() * 3 - 1 : 2 + Math.random() * 8) * fs;
    const l = 2.5 + Math.random() * 2.5;
    const v = -(0.6 + Math.random() * 1.2) * fs;
    const s = gauss() * SPREAD_SIGMA * fs;
    let x = edgeX[k] - edgeNx[k] * depth + (Math.random() - 0.5) * 2 * fs;
    let y = edgeY[k] - edgeNy[k] * depth;
    const startAge = warm * l;
    if (startAge > 0) {
      // Pre-warm analytically so the first frame already shows a full plume.
      const frames = startAge * 60;
      y += v * frames;
      x += (s * frames * startAge) / (2 * l);
    }
    px[i] = x;
    py[i] = y;
    vy[i] = v;
    sx[i] = s;
    life[i] = l;
    age[i] = startAge;
    const rr = Math.random();
    r0[i] = (1 + 6 * rr * rr * rr) * fs;
    colorCursor = (colorCursor + 1) & 3;
    row[i] = colorCursor * 2 + (Math.random() < BUBBLE_SHARE ? 1 : 0);
    front[i] = isFront;
    alive[i] = 1;
  }

  function seedParticles() {
    for (let i = 0; i < capacity; i++) {
      if (i < target) spawn(i, Math.random() * 0.98);
      else alive[i] = 0;
    }
  }

  function update(dt: number) {
    const dtf = dt * 60;
    const tn = simTime * NOISE_SPEED;
    const drift = DRIFT * frameScale;
    const ns = NOISE_SCALE / frameScale;
    for (let i = 0; i < capacity; i++) {
      if (alive[i] === 0) continue;
      const a = age[i] + dt;
      const y = py[i] + vy[i] * dtf;
      if (a >= life[i] || y < -8) {
        if (i < target) spawn(i, 0);
        else alive[i] = 0;
        continue;
      }
      age[i] = a;
      py[i] = y;
      const x = px[i];
      // Drift eases in over the first ~0.5 s so bubbles leave the surface straight up before the noise takes them.
      const ease = a < DRIFT_EASE_S ? a / DRIFT_EASE_S : 1;
      px[i] = x + (noise(x * ns, y * ns + tn) * drift * ease + (sx[i] * a) / life[i]) * dtf;
    }
  }

  function drawParticles(layer: number) {
    if (!atlas) return;
    const img = atlas;
    const w = cssW;
    for (let i = 0; i < capacity; i++) {
      if (alive[i] === 0 || front[i] !== layer) continue;
      const a = age[i];
      const p = a / life[i];
      const q = 1 - p;
      const birth = a < 0.18 ? a / 0.18 : 1;
      const r = r0[i] * Math.sqrt(q) * (0.45 + 0.55 * birth);
      if (r < 0.3) continue;
      const x = px[i];
      const y = py[i];
      // 0.9 → 0 over the life, eased (1 − p^1.5) so bubbles stay visible higher up the plume. The front layer
      // (over the tablet face) is a touch lower so the additive core does not blow out.
      let alpha = (layer === 1 ? 0.8 : 0.9) * (1 - p * Math.sqrt(p)) * birth;
      if (y < topFade) alpha *= y > 0 ? y / topFade : 0;
      const edgeDist = x < w - x ? x : w - x;
      if (edgeDist < sideFade) alpha *= edgeDist > 0 ? edgeDist / sideFade : 0;
      if (alpha < 0.012) continue;
      const b = r <= 2 ? 0 : r <= 4 ? 1 : 2;
      const cs = cellSize[b];
      const d = (cs * r) / BUCKET_R[b];
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, cellX[b], row[i] * rowPitch, cs, cs, x * dpr - d / 2, y * dpr - d / 2, d, d);
    }
    ctx.globalAlpha = 1;
  }

  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, devW, devH);
    if (glow) ctx.drawImage(glow, 0, 0, devW, devH);
    ctx.globalCompositeOperation = "lighter";
    drawParticles(0);
    ctx.globalCompositeOperation = "source-over";
    if (tabletLayer) ctx.drawImage(tabletLayer, tabletDX, tabletDY);
    ctx.globalCompositeOperation = "lighter";
    drawParticles(1);
    ctx.globalCompositeOperation = "source-over";
  }

  /* ---------- loop ---------- */

  function recordSample(ms: number, now: number) {
    samples[sampleCursor] = ms;
    sampleCursor = (sampleCursor + 1) % STATS_WINDOW;
    if (sampleCount < STATS_WINDOW) sampleCount++;
    if (now - lastStats < STATS_INTERVAL_MS) return;
    lastStats = now;
    let sum = 0;
    for (let i = 0; i < sampleCount; i++) sum += samples[i];
    const avg = sum / sampleCount;
    canvas.dataset.frameMs = avg.toFixed(2);
    if (runningMs > ADAPT_WARMUP_MS && avg > budgetMs && target > minParticles) {
      target = Math.max(minParticles, Math.round(target * 0.8));
      sampleCount = 0;
      sampleCursor = 0;
    }
    canvas.dataset.particles = String(target);
    // Pick up zoom / monitor changes without a listener.
    const nextDpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    if (nextDpr !== dpr) applySize();
  }

  function frame(now: number) {
    rafId = 0;
    if (holds !== 0 || destroyed) return;
    rafId = requestAnimationFrame(frame);
    // Hold the loop near 60 fps on 120/144 Hz displays (every other vsync); 60/90 Hz draw every vsync.
    if (lastDraw !== 0 && now - lastDraw < MIN_FRAME_GAP_MS) return;
    const t0 = performance.now();
    let dt = lastNow === 0 ? 1 / 60 : (now - lastNow) / 1000;
    if (dt > 0.05) dt = 0.05;
    else if (dt <= 0) dt = 1 / 60;
    lastNow = now;
    lastDraw = now;
    simTime += dt;
    runningMs += dt * 1000;
    update(dt);
    render();
    recordSample(performance.now() - t0, t0);
  }

  function sync() {
    if (destroyed) return;
    if (holds === 0) {
      if (rafId === 0) {
        lastNow = 0;
        lastDraw = 0;
        rafId = requestAnimationFrame(frame);
      }
    } else if (rafId !== 0) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  /* ---------- sizing / readiness ---------- */

  function applySize() {
    if (cssW < 2 || cssH < 2) {
      holds |= HOLD_NO_SIZE;
      sync();
      return;
    }
    holds &= ~HOLD_NO_SIZE;
    dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
    devW = Math.round(cssW * dpr);
    devH = Math.round(cssH * dpr);
    if (canvas.width !== devW) canvas.width = devW;
    if (canvas.height !== devH) canvas.height = devH;
    computeLayout();
    buildAtlas();
    buildGlow();
    if (source && edge) {
      computeEdge();
      buildTablet();
      seedParticles();
      initialized = true;
      holds &= ~HOLD_NOT_READY;
      // Draw one settled frame right away, even off-screen or paused, so the canvas always has content
      // (full-page captures, scrolling in) and never shows a blank frame after a resize.
      drawStill();
    }
    sync();
  }

  function drawStill() {
    if (!initialized) return;
    render();
    if (!firstFrameSent) {
      firstFrameSent = true;
      options.onFirstFrame?.();
    }
  }

  async function prepareSource() {
    let resolved: TabletSource | null = null;
    let profile: EdgeProfile | null = null;
    if (options.tabletSrc) {
      const img = await loadImage(options.tabletSrc, 2500);
      if (img && !destroyed) {
        try {
          const info = analyzeImage(img);
          if (info) {
            resolved = { kind: "image", img, nw: info.nw, nh: info.nh, bbox: info.bbox };
            profile = info.edge;
          }
        } catch {
          // Tainted or undecodable artwork: keep the canvas exportable with the procedural tablet.
        }
      }
    }
    if (!resolved) {
      try {
        await document.fonts?.load?.(`700 64px ${fontFamily}`, "Q");
      } catch {
        // Font loading API unavailable; the system fallback is fine.
      }
      resolved = { kind: "procedural" };
      // Face 0.44 × width; with the drawn side wall the whole tablet is ~2:1, like the SVG mark.
      profile = proceduralEdge(0.44);
    }
    if (destroyed) return;
    source = resolved;
    edge = profile;
    applySize();
  }

  void prepareSource();

  return {
    resize(width: number, height: number) {
      if (destroyed) return;
      const w = Math.round(width * 100) / 100;
      const h = Math.round(height * 100) / 100;
      const nextDpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
      if (w === cssW && h === cssH && nextDpr === dpr && !(holds & HOLD_NO_SIZE)) return;
      cssW = w;
      cssH = h;
      applySize();
    },
    setHold(reason: number, on: boolean) {
      if (destroyed) return;
      if (on) holds |= reason;
      else holds &= ~reason;
      sync();
    },
    still() {
      holds |= HOLD_STILL;
      sync();
      drawStill();
    },
    destroy() {
      destroyed = true;
      if (rafId !== 0) cancelAnimationFrame(rafId);
      rafId = 0;
      // Release GPU memory held by the offscreen layers.
      for (const c of [atlas, glow, tabletLayer]) {
        if (c) {
          c.width = 0;
          c.height = 0;
        }
      }
      atlas = glow = tabletLayer = null;
    },
  };
}
