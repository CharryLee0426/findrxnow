"use client";

import { useEffect, useRef } from "react";

export type HeroStatus = "restricted" | "activating" | "optimal";
export type HeroPhase = { flow: number; status: HeroStatus; minutes: number };

/**
 * A looping "thermal scan" of a vascular network, drawn on a 2D canvas instead of shipping a video:
 * restricted flow (thin, cool vessels) → a treatment scan sweeps across → vessels dilate and heat up
 * with dense, fast flow and a visible pulse. Pauses offscreen and renders one still frame for
 * prefers-reduced-motion.
 */

const LOOP_SECONDS = 12;
const SCAN_START = 3;
const SCAN_END = 5.4;
const FADE_IN = 0.9;
const FADE_OUT = 1.3;
const STEP_PX = 6;
const CHUNK = 7;
const ACTIVATION_RAMP = 0.22;

type Rgb = [number, number, number];

const HEAT_STOPS: Array<[number, Rgb]> = [
  [0, [52, 98, 235]],
  [0.3, [96, 96, 240]],
  [0.52, [214, 62, 120]],
  [0.72, [255, 84, 48]],
  [0.88, [255, 138, 64]],
  [1, [255, 200, 130]],
];

function heatRgb(h: number): Rgb {
  for (let i = 1; i < HEAT_STOPS.length; i++) {
    const [p1, c1] = HEAT_STOPS[i];
    if (h <= p1) {
      const [p0, c0] = HEAT_STOPS[i - 1];
      const k = (h - p0) / (p1 - p0);
      return [c0[0] + (c1[0] - c0[0]) * k, c0[1] + (c1[1] - c0[1]) * k, c0[2] + (c1[2] - c0[2]) * k];
    }
  }
  return HEAT_STOPS[HEAT_STOPS.length - 1][1];
}

const LUT_SIZE = 48;
const HEAT_LUT = Array.from({ length: LUT_SIZE }, (_, i) => {
  const [r, g, b] = heatRgb(i / (LUT_SIZE - 1)).map(Math.round);
  return `rgb(${r},${g},${b})`;
});
const SPRITE_LEVELS = 16;

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const lutIndex = (h: number) => Math.round(clamp01(h) * (LUT_SIZE - 1));
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Vessel = {
  xs: Float32Array;
  ys: Float32Array;
  us: Float32Array;
  lens: Float32Array;
  total: number;
  width: number;
  depth: number;
};

type Particle = { vessel: number; s: number; idx: number; speed: number; size: number; lane: number; seed: number };

type Scene = {
  width: number;
  height: number;
  vessels: Vessel[];
  particles: Particle[];
  focusX: number;
  focusY: number;
  x0: number;
  x1: number;
  background: HTMLCanvasElement;
};

function makeVessel(points: Array<[number, number]>, x0: number, x1: number, width: number, depth: number): Vessel {
  const n = points.length;
  const xs = new Float32Array(n);
  const ys = new Float32Array(n);
  const us = new Float32Array(n);
  const lens = new Float32Array(n);
  let total = 0;
  for (let i = 0; i < n; i++) {
    const [x, y] = points[i];
    xs[i] = x;
    ys[i] = y;
    us[i] = (x - x0) / (x1 - x0);
    if (i > 0) total += Math.hypot(x - xs[i - 1], y - ys[i - 1]);
    lens[i] = total;
  }
  return { xs, ys, us, lens, total, width, depth };
}

function buildScene(width: number, height: number, dpr: number): Scene {
  const rand = mulberry32(20261012);
  const mobile = width < 768;
  const focusX = width * (mobile ? 0.62 : 0.7);
  const focusY = height * (mobile ? 0.34 : 0.46);
  const sigma = width * (mobile ? 0.3 : 0.22);
  const x0 = -0.06 * width;
  const x1 = 1.06 * width;
  const mainCount = mobile ? 5 : 7;
  const vessels: Vessel[] = [];

  for (let i = 0; i < mainCount; i++) {
    const spread = (i + 0.5) / mainCount;
    const baseY = height * (0.08 + 0.88 * spread) + (rand() - 0.5) * height * 0.05;
    const a1 = height * (0.025 + rand() * 0.035);
    const f1 = 0.6 + rand() * 0.8;
    const p1 = rand() * Math.PI * 2;
    const a2 = height * (0.006 + rand() * 0.01);
    const f2 = 2 + rand() * 2.5;
    const p2 = rand() * Math.PI * 2;
    const pinch = 0.55 + rand() * 0.25;
    const separation = (spread - 0.5) * height * 0.14;

    const points: Array<[number, number]> = [];
    for (let x = x0; x <= x1; x += STEP_PX) {
      const n = x / width;
      const bump = Math.exp(-(((x - focusX) / sigma) ** 2)) * pinch;
      const y =
        baseY +
        (focusY + separation - baseY) * bump +
        a1 * Math.sin(n * Math.PI * 2 * f1 + p1) +
        a2 * Math.sin(n * Math.PI * 2 * f2 + p2);
      points.push([x, y]);
    }
    const mainWidth = (mobile ? 1.3 : 1.6) + rand() * 1.1;
    vessels.push(makeVessel(points, x0, x1, mainWidth, 0.62 + rand() * 0.38));

    const branchCount = mobile ? 1 : 2 + Math.floor(rand() * 2);
    for (let b = 0; b < branchCount; b++) {
      const k = Math.floor(points.length * (0.12 + rand() * 0.76));
      const [sx, sy] = points[k];
      const [nx, ny] = points[Math.min(points.length - 1, k + 1)];
      let angle = Math.atan2(ny - sy, nx - sx) + (rand() < 0.5 ? -1 : 1) * (0.35 + rand() * 0.45);
      const curvature = (rand() - 0.5) * 0.007;
      const length = width * (0.1 + rand() * 0.2);
      const branch: Array<[number, number]> = [[sx, sy]];
      let x = sx;
      let y = sy;
      for (let travelled = 0; travelled < length; travelled += STEP_PX) {
        angle += curvature * STEP_PX;
        x += Math.cos(angle) * STEP_PX;
        y += Math.sin(angle) * STEP_PX;
        branch.push([x, y]);
      }
      vessels.push(makeVessel(branch, x0, x1, mainWidth * (0.42 + rand() * 0.2), 0.5 + rand() * 0.4));
    }
  }

  const area = width * height;
  const count = Math.round(Math.min(560, Math.max(170, area / (mobile ? 2600 : 2300))));
  const weights = vessels.map((v) => v.total * v.width);
  const weightSum = weights.reduce((a, b) => a + b, 0);
  const particles: Particle[] = [];
  for (let i = 0; i < count; i++) {
    let pick = rand() * weightSum;
    let vessel = 0;
    while (vessel < vessels.length - 1 && pick > weights[vessel]) pick -= weights[vessel++];
    const v = vessels[vessel];
    const s = rand() * v.total;
    let idx = 0;
    while (idx < v.lens.length - 2 && v.lens[idx + 1] < s) idx++;
    particles.push({
      vessel,
      s,
      idx,
      speed: 34 + rand() * 56,
      size: 0.7 + rand() * 1.3,
      lane: rand() - 0.5,
      seed: rand() * 1000,
    });
  }

  const background = document.createElement("canvas");
  background.width = Math.round(width * dpr);
  background.height = Math.round(height * dpr);
  const bg = background.getContext("2d");
  if (bg) {
    bg.scale(dpr, dpr);
    bg.fillStyle = "#040a1f";
    bg.fillRect(0, 0, width, height);
    const blob = (x: number, y: number, r: number, color: string) => {
      const g = bg.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, "rgba(4,10,31,0)");
      bg.fillStyle = g;
      bg.fillRect(0, 0, width, height);
    };
    blob(focusX, focusY, width * 0.6, "rgba(18,40,110,0.85)");
    blob(width * 0.15, height * 0.15, width * 0.45, "rgba(40,24,110,0.45)");
    blob(width * 0.9, height * 0.95, width * 0.4, "rgba(10,60,120,0.4)");
    bg.strokeStyle = "rgba(148,180,255,0.045)";
    bg.lineWidth = 1;
    const grid = 64;
    bg.beginPath();
    for (let gx = (width % grid) / 2; gx < width; gx += grid) {
      bg.moveTo(gx + 0.5, 0);
      bg.lineTo(gx + 0.5, height);
    }
    for (let gy = (height % grid) / 2; gy < height; gy += grid) {
      bg.moveTo(0, gy + 0.5);
      bg.lineTo(width, gy + 0.5);
    }
    bg.stroke();
  }

  return { width, height, vessels, particles, focusX, focusY, x0, x1, background };
}

function makeSprites(): HTMLCanvasElement[] {
  return Array.from({ length: SPRITE_LEVELS }, (_, i) => {
    const [r, g, b] = heatRgb(i / (SPRITE_LEVELS - 1)).map(Math.round);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 32;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
      grad.addColorStop(0, "rgba(255,236,220,0.85)");
      grad.addColorStop(0.18, `rgba(${r},${g},${b},0.9)`);
      grad.addColorStop(0.45, `rgba(${r},${g},${b},0.22)`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 32, 32);
    }
    return canvas;
  });
}

function scanFront(t: number) {
  if (t < SCAN_START) return -0.3;
  if (t > SCAN_END) return 1.35;
  return -0.15 + easeInOut((t - SCAN_START) / (SCAN_END - SCAN_START)) * 1.5;
}

/** Sharp systolic spike that decays, ~70 bpm. */
function heartbeat(t: number) {
  const phase = (((t * 1.15) % 1) + 1) % 1;
  return Math.exp(-phase * 8);
}

function phaseAt(t: number): HeroPhase {
  const front = scanFront(t);
  const progress = clamp01((front + 0.1) / 1.3);
  const status: HeroStatus = t < SCAN_START ? "restricted" : t < SCAN_END + 0.2 ? "activating" : "optimal";
  const flow = Math.round(31 + 65 * progress + (status === "optimal" ? heartbeat(t) * 1.5 : 0));
  return { flow, status, minutes: Math.min(15, (t / SCAN_END) * 15) };
}

function drawFrame(ctx: CanvasRenderingContext2D, scene: Scene, sprites: HTMLCanvasElement[], t: number, dt: number) {
  const { width, height, vessels, particles, focusX, focusY, x0, x1 } = scene;
  const front = scanFront(t);
  const fade = Math.min(1, t / FADE_IN) * (t > LOOP_SECONDS - FADE_OUT ? (LOOP_SECONDS - t) / FADE_OUT : 1);
  const globalActivation = clamp01((front + 0.1) / 1.3);
  const activation = (u: number) => clamp01((front - u) / ACTIVATION_RAMP);

  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.drawImage(scene.background, 0, 0, width, height);

  ctx.globalCompositeOperation = "lighter";

  if (globalActivation > 0) {
    const bloom = ctx.createRadialGradient(focusX, focusY, 0, focusX, focusY, width * 0.38);
    bloom.addColorStop(0, `rgba(255,106,61,${0.17 * globalActivation * fade})`);
    bloom.addColorStop(0.45, `rgba(214,72,128,${0.07 * globalActivation * fade})`);
    bloom.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.lineCap = "butt";
  ctx.lineJoin = "round";
  for (const v of vessels) {
    const n = v.xs.length;
    const depthAlpha = fade * v.depth;
    for (let i = 0; i < n - 1; i += CHUNK) {
      const j = Math.min(n - 1, i + CHUNK);
      const u = v.us[(i + j) >> 1];
      const a = activation(u);
      const pulse = a * heartbeat(t - u * 0.9);
      const heat = Math.min(1, a * 0.7 + pulse * 0.24);
      const w = v.width * (0.55 + 0.95 * a + 0.3 * pulse);

      ctx.beginPath();
      ctx.moveTo(v.xs[i], v.ys[i]);
      for (let k = i + 1; k <= j; k++) ctx.lineTo(v.xs[k], v.ys[k]);

      ctx.strokeStyle = HEAT_LUT[lutIndex(heat)];
      ctx.globalAlpha = depthAlpha * (0.05 + 0.09 * a);
      ctx.lineWidth = w * 7;
      ctx.stroke();
      ctx.globalAlpha = depthAlpha * (0.24 + 0.3 * a);
      ctx.lineWidth = w * 2.2;
      ctx.stroke();
      ctx.strokeStyle = HEAT_LUT[lutIndex(heat + 0.1)];
      ctx.globalAlpha = depthAlpha * (0.4 + 0.32 * a);
      ctx.lineWidth = Math.max(0.6, w * 0.7);
      ctx.stroke();
    }
  }

  for (const p of particles) {
    const v = vessels[p.vessel];
    const a = activation(v.us[p.idx]);
    p.s += p.speed * (0.22 + 1.95 * a) * dt;
    if (p.s >= v.total) {
      p.s %= v.total;
      p.idx = 0;
    }
    while (p.idx < v.lens.length - 2 && v.lens[p.idx + 1] < p.s) p.idx++;

    const i = p.idx;
    const dx = v.xs[i + 1] - v.xs[i];
    const dy = v.ys[i + 1] - v.ys[i];
    const seg = v.lens[i + 1] - v.lens[i] || 1;
    const k = (p.s - v.lens[i]) / seg;
    const w = v.width * (0.55 + 0.95 * a);
    const norm = Math.hypot(dx, dy) || 1;
    const x = v.xs[i] + dx * k - (dy / norm) * p.lane * w * 1.1;
    const y = v.ys[i] + dy * k + (dx / norm) * p.lane * w * 1.1;

    const flicker = a > 0.6 ? 1 : 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 2.6 + p.seed));
    const heat = Math.min(1, a * 0.78 + 0.16 * heartbeat(t - v.us[i] * 0.9) * a);
    const r = p.size * (1.5 + 2 * a) * 2.4;
    ctx.globalAlpha = fade * v.depth * flicker * (0.3 + 0.5 * a);
    ctx.drawImage(sprites[Math.round(heat * (SPRITE_LEVELS - 1))], x - r, y - r, r * 2, r * 2);
  }

  if (globalActivation > 0.05) {
    const beatPhase = (((t * 1.15) % 1) + 1) % 1;
    ctx.globalAlpha = (1 - beatPhase) * 0.28 * globalActivation * fade;
    ctx.strokeStyle = "rgb(255,150,100)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(focusX, focusY, 18 + beatPhase * Math.min(width, height) * 0.22, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (t > SCAN_START - 0.1 && t < SCAN_END + 0.4) {
    const x = x0 + front * (x1 - x0);
    const visibility = Math.min(1, (t - SCAN_START + 0.1) / 0.3) * Math.min(1, (SCAN_END + 0.4 - t) / 0.4);
    const band = ctx.createLinearGradient(x - 220, 0, x, 0);
    band.addColorStop(0, "rgba(56,189,248,0)");
    band.addColorStop(1, "rgba(56,189,248,0.16)");
    ctx.globalAlpha = visibility * fade;
    ctx.fillStyle = band;
    ctx.fillRect(x - 220, 0, 220, height);
    ctx.fillStyle = "rgba(210,240,255,0.85)";
    ctx.fillRect(x - 1, 0, 2, height);
  }

  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
}

export function HeroCanvas({ onPhase }: { onPhase?: (phase: HeroPhase) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onPhaseRef = useRef(onPhase);

  useEffect(() => {
    onPhaseRef.current = onPhase;
  }, [onPhase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { alpha: false });
    if (!canvas || !ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sprites = makeSprites();
    let scene: Scene | null = null;
    let clock = 0.2;
    let last = 0;
    let lastReport = 0;
    let raf = 0;
    let onScreen = true;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, rect.width > 1600 ? 1.5 : 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      scene = buildScene(rect.width, rect.height, dpr);
      if (reduceMotion) {
        drawFrame(ctx, scene, sprites, 7.5, 0);
        onPhaseRef.current?.(phaseAt(7.5));
      }
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!scene) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      clock = (clock + dt) % LOOP_SECONDS;
      drawFrame(ctx, scene, sprites, clock, dt);
      if (now - lastReport > 120) {
        lastReport = now;
        onPhaseRef.current?.(phaseAt(clock));
      }
    };

    const start = () => {
      if (reduceMotion || raf || !onScreen || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    resize();
    start();

    const resizeObserver = new ResizeObserver(() => resize());
    resizeObserver.observe(canvas);
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) start();
      else stop();
    });
    visibilityObserver.observe(canvas);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 size-full" aria-hidden="true" />;
}
