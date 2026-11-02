"use client";

import {
  animate,
  motion,
  type MotionValue,
  useInView,
  useMotionValue,
  useTransform,
} from "framer-motion";
import { type ReactNode, useEffect, useId, useRef } from "react";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

/*
 * Spec §5 PackageBox: the 7-day delivery illustration — a layered inline SVG drawn in true isometric projection
 * (30°), no 3-D library. Scene: a matte charcoal mailer with its lid propped open, a QUINT-blue inner box rising
 * out of it with the wordmark debossed on top, a blister card of ten blue tablets peeking out, and a white
 * shipping label that reads only "FINDRXNOW · PRIORITY" (no drug names — the discreet-packaging point).
 *
 * Geometry is computed once at module scope from a 3-D model, so every face, edge and printed detail lines up.
 * Printed details (label, wordmark, blister) are drawn flat in their face's own 2-D coordinates and mapped onto
 * the face with an affine matrix.
 *
 * Motion (framer-motion, once, on entering the viewport): the lid swings open 0° → 35° about its hinge over 0.8 s,
 * the inner box rises 16 px, the blister card slides up after it, and a --success ring pulses around the label.
 * The OPEN pose is the untransformed geometry; the server renders the closed / lowered transforms inline and each
 * animated element carries `data-reveal`, so the reduced-motion and no-JS overrides (transform: none) leave the
 * box open and complete. The ring starts invisible and is simply never played in those cases.
 */

export type PackageBoxProps = { alt: string; className?: string };

type V3 = readonly [number, number, number];
type Mat = readonly [number, number, number, number, number, number];

/* -------------------------------------------------------------------------------------------- model */

// Literal trig constants (not Math.cos) so the server and every browser produce byte-identical markup.
const COS30 = 0.8660254037844386;
const LID_OPEN_COS = 0.8191520442889918; // cos 35°
const LID_OPEN_SIN = 0.573576436351046; // sin 35°
const LID_OPEN_DEG = 35;

/** Screen position of the model origin (the box's back-bottom corner) inside the 640 × 520 viewBox, and scale. */
const OX = 364;
const OY = 204;
const K = 1.12;

/** Outer mailer: X = depth (hinge → lid's free edge), Y = length, Z = height. */
const A = 198;
const B = 290;
const H = 116;
const T = 5; // wall thickness
const BOARD = 3; // lid board thickness
const FLAP = 20; // the lid's front tuck flap

/** Inner QUINT box (open pose). */
const IX0 = 30;
const IX1 = 150;
const IY0 = 36;
const IY1 = 252;
const IZ0 = 28;
const IZ1 = H - 14; // sits just below the rim, where the propped lid's window shows its whole printed top
const INNER_RISE = 16; // viewBox px

/** Blister card (open pose): stands in a slot by the front wall, leaning back 6°, its pockets above the rim. */
const CARD_W = 150;
const CARD_H = 118;
const CARD_TILT_SIN = 0.10452846326765347; // sin 6°
const CARD_TILT_COS = 0.9945218953682733; // cos 6°
const CARD_Y = 214; // the card's left edge (it spans Y = CARD_Y − CARD_W … CARD_Y)
const CARD_BOTTOM_X = 186;
const CARD_BOTTOM_Z = 56;
const CARD_RISE = 68; // viewBox px; lowered this far, the card sits fully inside the closed box

const iso = (p: V3): [number, number] => [OX + (p[0] - p[1]) * COS30 * K, OY + ((p[0] + p[1]) * 0.5 - p[2]) * K];
const fmt = (n: number) => String(Math.round(n * 100) / 100);
const poly = (...ps: V3[]) => ps.map((p) => iso(p).map(fmt).join(",")).join(" ");
const line = (p: V3, q: V3) => `M${iso(p).map(fmt).join(",")}L${iso(q).map(fmt).join(",")}`;

/** Affine map from a face's flat 2-D coordinates (u → right, v → down) to the screen: origin + u·U + v·V. */
function faceMatrix(o: V3, u: V3, v: V3): Mat {
  const [e, f] = iso(o);
  return [
    (u[0] - u[1]) * COS30 * K,
    ((u[0] + u[1]) * 0.5 - u[2]) * K,
    (v[0] - v[1]) * COS30 * K,
    ((v[0] + v[1]) * 0.5 - v[2]) * K,
    e,
    f,
  ];
}
const mul = (m: Mat, n: Mat): Mat => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
function inv(m: Mat): Mat {
  const det = m[0] * m[3] - m[1] * m[2];
  const a = m[3] / det;
  const b = -m[1] / det;
  const c = -m[2] / det;
  const d = m[0] / det;
  return [a, b, c, d, -(a * m[4] + c * m[5]), -(b * m[4] + d * m[5])];
}
const svgMatrix = (m: Mat) => `matrix(${m.map(fmt).join(" ")})`;
const cssMatrix = (m: Mat) => `matrix(${m.map((n) => n.toFixed(5)).join(", ")})`;

/* Lid: hinged on the back-left top edge (X = 0, Z = H, along Y); opening lifts the free edge (X = A). */
const rotVec = (v: V3, cos: number, sin: number): V3 => [v[0] * cos - v[2] * sin, v[1], v[0] * sin + v[2] * cos];
const rotPt = (p: V3, cos: number, sin: number): V3 => {
  const r = rotVec([p[0], p[1], p[2] - H], cos, sin);
  return [r[0], r[1], r[2] + H];
};

/** A flat part of the lid, given in closed-lid coordinates. */
type LidPlane = { o: V3; u: V3; v: V3 };
const lidFace = ({ o, u, v }: LidPlane, cos: number, sin: number) =>
  faceMatrix(rotPt(o, cos, sin), rotVec(u, cos, sin), rotVec(v, cos, sin));

const LID_TOP: LidPlane = { o: [0, B, H + BOARD], u: [0, -1, 0], v: [1, 0, 0] }; // u: B long, v: A deep
const LID_FRONT_EDGE: LidPlane = { o: [A, B, H + BOARD], u: [0, -1, 0], v: [0, 0, -1] }; // B × BOARD
const LID_SIDE_EDGE: LidPlane = { o: [0, B, H + BOARD], u: [1, 0, 0], v: [0, 0, -1] }; // A × BOARD
const LID_FLAP: LidPlane = { o: [A - T, B, H], u: [0, -1, 0], v: [0, 0, -1] }; // B × FLAP, tucks inside the wall

/** CSS transform taking a lid part from its drawn (open) pose to the pose at `deg` degrees open. */
function lidTransform(plane: LidPlane, deg: number) {
  if (deg >= LID_OPEN_DEG) return "none";
  const rad = (deg * Math.PI) / 180;
  const cos = deg === 0 ? 1 : Math.cos(rad);
  const sin = deg === 0 ? 0 : Math.sin(rad);
  return cssMatrix(mul(lidFace(plane, cos, sin), inv(lidFace(plane, LID_OPEN_COS, LID_OPEN_SIN))));
}

/* Printed faces (open pose). */
const M_LID_TOP = svgMatrix(lidFace(LID_TOP, LID_OPEN_COS, LID_OPEN_SIN));
const M_LID_FRONT = svgMatrix(lidFace(LID_FRONT_EDGE, LID_OPEN_COS, LID_OPEN_SIN));
const M_LID_SIDE = svgMatrix(lidFace(LID_SIDE_EDGE, LID_OPEN_COS, LID_OPEN_SIN));
const M_LID_FLAP = svgMatrix(lidFace(LID_FLAP, LID_OPEN_COS, LID_OPEN_SIN));

/** Shipping label on the right-front face (X = A): u runs along −Y (up-right on screen), v down. */
const LABEL_W = 168;
const LABEL_H = 74;
const LABEL_Y = 232; // left edge
const LABEL_Z = 88; // top edge
const M_LABEL = svgMatrix(faceMatrix([A, LABEL_Y, LABEL_Z], [0, -1, 0], [0, 0, -1]));

/** Inner box top: u along −Y, v along +X (letters stand toward the back-left, as print on a top face does). */
const M_INNER_TOP = svgMatrix(faceMatrix([IX0, IY1, IZ1], [0, -1, 0], [1, 0, 0]));
/** Inner box right face (X = IX1). */
const M_INNER_RIGHT = svgMatrix(faceMatrix([IX1, IY1, IZ1], [0, -1, 0], [0, 0, -1]));

/** Blister card face, from its top-left corner; v runs down the tilted card. */
const CARD_TOP: V3 = [CARD_BOTTOM_X - CARD_H * CARD_TILT_SIN, CARD_Y, CARD_BOTTOM_Z + CARD_H * CARD_TILT_COS];
const M_CARD = svgMatrix(faceMatrix(CARD_TOP, [0, -1, 0], [CARD_TILT_SIN, 0, -CARD_TILT_COS]));

/* Fixed pseudo-random barcode (deterministic so server and client markup match). */
const BARCODE = [2, 1, 1, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2, 1, 3, 1, 1, 2, 2, 1, 1, 3, 1, 2, 1, 1, 3, 2, 1, 1, 2, 1, 1, 2, 3, 1];

/* Palette: spec tokens (--brand-*, --success, --line) plus the charcoal mailer greys. */
const BRAND_500 = "#2B7FFF";
const BRAND_400 = "#5AA6FF";
const BRAND_300 = "#8FD0FF";
const SUCCESS = "#3EE6A5";
const LINE = "rgba(255,255,255,0.08)";
const EDGE = "rgba(255,255,255,0.16)";

/* ----------------------------------------------------------------------------------------- component */

export function PackageBox({ alt, className = "" }: PackageBoxProps) {
  const ref = useRef<SVGSVGElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (name: string) => `pb${uid}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;

  const reduce = usePrefersReducedMotion() === true;
  const inView = useInView(ref, { once: true, amount: 0.45 });

  const lid = useMotionValue(0); // degrees open
  const inner = useMotionValue(INNER_RISE); // px below the open pose
  const card = useMotionValue(CARD_RISE);
  const glow = useMotionValue(0.15);
  const ring = useMotionValue(0);
  const ringScale = useTransform(ring, [0, 1], [1, 1.14]);
  const ringOpacity = useTransform(ring, [0, 0.18, 1], [0, 1, 0]);

  useEffect(() => {
    if (reduce) {
      lid.set(LID_OPEN_DEG);
      inner.set(0);
      card.set(0);
      glow.set(1);
      ring.set(1); // finished state of the one-off pulse (fully transparent)
      return;
    }
    if (!inView) return;
    const ease = [0.22, 1, 0.36, 1] as const;
    const hold = 0.2; // let the closed box register (the section is still fading in) before the lid swings
    const controls = [
      animate(lid, LID_OPEN_DEG, { duration: 0.8, delay: hold, ease }),
      animate(glow, 1, { duration: 0.9, delay: hold, ease }),
      animate(inner, 0, { duration: 0.7, delay: hold + 0.25, ease }),
      animate(card, 0, { duration: 0.75, delay: hold + 0.4, ease }),
      animate(ring, 1, { duration: 1.1, delay: hold + 0.85, ease: "easeOut" }),
    ];
    return () => controls.forEach((c) => c.stop());
  }, [inView, reduce, lid, inner, card, glow, ring]);

  const innerY = useTransform(inner, (v) => `translate(0px, ${v}px)`);
  const cardY = useTransform(card, (v) => `translate(0px, ${v}px)`);

  return (
    <svg
      ref={ref}
      viewBox="0 0 640 520"
      role="img"
      aria-label={alt}
      className={`block h-auto w-full ${className}`}
      shapeRendering="geometricPrecision"
    >
      <g aria-hidden="true">
        <defs>
          <radialGradient id={id("stage")} cx="50%" cy="54%" r="50%">
            <stop offset="0%" stopColor={BRAND_500} stopOpacity="0.22" />
            <stop offset="55%" stopColor={BRAND_500} stopOpacity="0.07" />
            <stop offset="100%" stopColor={BRAND_500} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={id("floorFade")} cx="52%" cy="78%" r="48%">
            <stop offset="0%" stopColor="#fff" stopOpacity="1" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <mask id={id("floorMask")} maskUnits="userSpaceOnUse" x="0" y="0" width="640" height="520">
            <rect width="640" height="520" fill={url("floorFade")} />
          </mask>
          <filter id={id("blurL")} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="16" />
          </filter>
          <filter id={id("blurS")} x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
          <filter id={id("bloom")} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="10" />
          </filter>
          <filter id={id("ringGlow")} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.2" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Mailer faces: matte charcoal #161B2A, lit from the upper left. */}
          <linearGradient id={id("faceLeft")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1F2639" />
            <stop offset="100%" stopColor="#161B2A" />
          </linearGradient>
          <linearGradient id={id("faceRight")} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#141927" />
            <stop offset="60%" stopColor="#10141F" />
            <stop offset="100%" stopColor="#0C0F19" />
          </linearGradient>
          <linearGradient id={id("lidTop")} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1A2031" />
            <stop offset="100%" stopColor="#222A3E" />
          </linearGradient>
          <linearGradient id={id("flap")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#151A28" />
            <stop offset="100%" stopColor="#1B2234" />
          </linearGradient>
          <linearGradient id={id("interior")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#14213F" />
            <stop offset="100%" stopColor="#070B16" />
          </linearGradient>

          {/* Inner QUINT box: --brand-500, top darkened toward the back where the lid shades it. */}
          <linearGradient id={id("innerTop")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1B4FB0" />
            <stop offset="45%" stopColor="#2672F0" />
            <stop offset="100%" stopColor={BRAND_500} />
          </linearGradient>
          <linearGradient id={id("innerRight")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2268DA" />
            <stop offset="100%" stopColor="#163F8C" />
          </linearGradient>
          <linearGradient id={id("innerLeft")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2F84FF" />
            <stop offset="100%" stopColor="#1D57BE" />
          </linearGradient>

          {/* Blister card: brushed foil with clear PVC pockets. */}
          <linearGradient id={id("foil")} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EEF2F9" />
            <stop offset="55%" stopColor="#C9D2E3" />
            <stop offset="100%" stopColor="#A9B5CB" />
          </linearGradient>
          <linearGradient id={id("tablet")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={BRAND_300} />
            <stop offset="38%" stopColor={BRAND_400} />
            <stop offset="100%" stopColor={BRAND_500} />
          </linearGradient>
          <linearGradient id={id("pocket")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.12" />
          </linearGradient>

          <radialGradient id={id("spill")} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={BRAND_400} stopOpacity="0.55" />
            <stop offset="100%" stopColor={BRAND_400} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Stage: soft blue pool of light and a faint isometric floor grid that fades out. */}
        <rect width="640" height="520" fill={url("stage")} />
        <g mask={url("floorMask")} stroke={BRAND_300} strokeOpacity="0.09" strokeWidth="1" fill="none">
          {Array.from({ length: 15 }, (_, i) => {
            const k = -160 + i * 40;
            return (
              <g key={k}>
                <path d={line([k, -220, 0], [k, 520, 0])} vectorEffect="non-scaling-stroke" />
                <path d={line([-220, k + 20, 0], [520, k + 20, 0])} vectorEffect="non-scaling-stroke" />
              </g>
            );
          })}
        </g>

        {/* Ground shadows: a wide soft drop and a tight contact shadow. */}
        <polygon
          points={poly([-6, -6, 0], [A + 44, 0, 0], [A + 44, B + 26, 0], [-6, B + 26, 0])}
          fill="#000"
          opacity="0.7"
          filter={url("blurL")}
        />
        <polygon
          points={poly([0, 0, 0], [A + 4, 0, 0], [A + 4, B + 4, 0], [0, B + 4, 0])}
          fill="#000"
          opacity="0.85"
          filter={url("blurS")}
        />

        {/* Interior, seen through the opening. */}
        <polygon points={poly([T, T, 0], [A - T, T, 0], [A - T, B - T, 0], [T, B - T, 0])} fill="#060912" />
        <polygon points={poly([T, T, 0], [T, B - T, 0], [T, B - T, H], [T, T, H])} fill={url("interior")} />
        <polygon points={poly([T, T, 0], [A - T, T, 0], [A - T, T, H], [T, T, H])} fill={url("interior")} />
        <polygon points={poly([0, 0, H], [A, 0, H], [A, T, H], [0, T, H])} fill="#262D42" />
        <polygon points={poly([0, 0, H], [T, 0, H], [T, B, H], [0, B, H])} fill="#262D42" />

        {/* Light pooling inside the box. */}
        <motion.g data-reveal="" style={{ opacity: glow }}>
          <ellipse
            cx={iso([IX1, (IY0 + IY1) / 2, IZ1])[0]}
            cy={iso([IX1, (IY0 + IY1) / 2, IZ1])[1]}
            rx="190"
            ry="100"
            fill={url("spill")}
            filter={url("bloom")}
          />
        </motion.g>

        {/* Inner QUINT box — rises 16 px out of the mailer. */}
        <motion.g data-reveal="" style={{ transform: innerY }}>
          <polygon
            points={poly([IX1, IY0, IZ0], [IX1, IY1, IZ0], [IX1, IY1, IZ1], [IX1, IY0, IZ1])}
            fill={url("innerRight")}
          />
          <polygon
            points={poly([IX0, IY1, IZ0], [IX1, IY1, IZ0], [IX1, IY1, IZ1], [IX0, IY1, IZ1])}
            fill={url("innerLeft")}
          />
          <polygon
            points={poly([IX0, IY0, IZ1], [IX1, IY0, IZ1], [IX1, IY1, IZ1], [IX0, IY1, IZ1])}
            fill={url("innerTop")}
          />
          {/* Rigid-box lid seam, 16 below the top. */}
          <path
            d={`${line([IX0, IY1, IZ1 - 16], [IX1, IY1, IZ1 - 16])}${line([IX1, IY1, IZ1 - 16], [IX1, IY0, IZ1 - 16]).replace("M", "L")}`}
            stroke="#0F3577"
            strokeOpacity="0.8"
            strokeWidth="1"
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
          {/* Lit top edges. */}
          <path
            d={`${line([IX0, IY1, IZ1], [IX1, IY1, IZ1])}${line([IX1, IY1, IZ1], [IX1, IY0, IZ1]).replace("M", "L")}`}
            stroke={BRAND_300}
            strokeOpacity="0.9"
            strokeWidth="1"
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={line([IX1, IY1, IZ0], [IX1, IY1, IZ1])}
            stroke={BRAND_300}
            strokeOpacity="0.45"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
          {/* Debossed QUINT wordmark in --brand-400. */}
          <g transform={M_INNER_TOP}>
            <Wordmark x={(IY1 - IY0) / 2} y={68} size={38} />
          </g>
          {/* Small debossed tablet mark on the side panel. */}
          <g transform={M_INNER_RIGHT}>
            <rect x="24" y="5" width="22" height="9" rx="4.5" fill="#1B56C2" />
            <rect x="24.6" y="5.6" width="22" height="9" rx="4.5" fill="none" stroke={BRAND_400} strokeOpacity="0.35" strokeWidth="0.8" />
          </g>
        </motion.g>

        {/* Blister card with ten QUINT tablets — slides up behind the inner box. */}
        <motion.g data-reveal="" style={{ transform: cardY }}>
          <g transform={M_CARD}>
            <Blister id={id} />
          </g>
        </motion.g>

        {/* Lid: tuck flap, board edges and top panel, each hinged about the back-left edge. */}
        <LidPart plane={LID_FLAP} lid={lid}>
          <g transform={M_LID_FLAP}>
            <path
              d={`M6 0H${B - 6}L${B - 16} ${FLAP - 3}Q${B - 18} ${FLAP} ${B - 22} ${FLAP}H22Q18 ${FLAP} 16 ${FLAP - 3}Z`}
              fill={url("flap")}
              stroke={LINE}
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        </LidPart>
        <LidPart plane={LID_FRONT_EDGE} lid={lid}>
          <g transform={M_LID_FRONT}>
            <rect width={B} height={BOARD} fill="#2B3349" />
          </g>
        </LidPart>
        <LidPart plane={LID_SIDE_EDGE} lid={lid}>
          <g transform={M_LID_SIDE}>
            <rect width={A} height={BOARD} fill="#2A3247" />
          </g>
        </LidPart>
        <LidPart plane={LID_TOP} lid={lid}>
          <g transform={M_LID_TOP}>
            <rect width={B} height={A} fill={url("lidTop")} stroke={LINE} strokeWidth="1" vectorEffect="non-scaling-stroke" />
            {/* Light catching the free edge. */}
            <rect y={A - 1.5} width={B} height="1.5" fill="#fff" opacity="0.14" />
          </g>
        </LidPart>

        {/* Front walls. */}
        <polygon
          points={poly([0, B, 0], [A, B, 0], [A, B, H], [0, B, H])}
          fill={url("faceLeft")}
          stroke={LINE}
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <polygon
          points={poly([A, 0, 0], [A, B, 0], [A, B, H], [A, 0, H])}
          fill={url("faceRight")}
          stroke={LINE}
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        {/* Wall rims (board thickness), catching light — and a little blue spill from inside. */}
        <polygon points={poly([A - T, 0, H], [A, 0, H], [A, B, H], [A - T, B, H])} fill="#2C344B" />
        <polygon points={poly([0, B - T, H], [A, B - T, H], [A, B, H], [0, B, H])} fill="#2C344B" />
        <path
          d={line([A, 0, H], [A, B, H])}
          stroke={BRAND_300}
          strokeOpacity="0.35"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <path d={line([0, B, H], [A, B, H])} stroke={EDGE} strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <path d={line([A, B, 0], [A, B, H])} stroke={EDGE} strokeWidth="1" vectorEffect="non-scaling-stroke" />

        {/* Shipping label: plain, no product name. */}
        <g transform={M_LABEL}>
          <rect x="1.5" y="2.5" width={LABEL_W} height={LABEL_H} rx="3" fill="#000" opacity="0.35" />
          <rect width={LABEL_W} height={LABEL_H} rx="3" fill="#F4F6FA" />
          <text
            x="12"
            y="21"
            className="q-mono"
            fontSize="11.5"
            fontWeight="600"
            letterSpacing="0.06em"
            fill="#0B1020"
          >
            FINDRXNOW · PRIORITY
          </text>
          <rect x="12" y="30" width={LABEL_W - 24} height="0.8" fill="#0B1020" opacity="0.25" />
          <Barcode x={12} y={38} width={LABEL_W - 24} height={26} />
          <motion.rect
            x="-7"
            y="-7"
            width={LABEL_W + 14}
            height={LABEL_H + 14}
            rx="8"
            fill="none"
            stroke={SUCCESS}
            strokeWidth="2.5"
            filter={url("ringGlow")}
            style={{ opacity: ringOpacity, scale: ringScale }}
          />
        </g>
      </g>
    </svg>
  );
}

/** One flat lid part: drawn in its open pose, transformed from the closed pose while the lid swings. */
function LidPart({ plane, lid, children }: { plane: LidPlane; lid: MotionValue<number>; children: ReactNode }) {
  const transform = useTransform(lid, (deg) => lidTransform(plane, deg));
  return (
    // The matrices are in viewBox coordinates: origin at the viewBox's (0, 0), not framer's default 50% 50%.
    <motion.g data-reveal="" style={{ transform, originX: 0, originY: 0, transformBox: "view-box" }}>
      {children}
    </motion.g>
  );
}

/** "QUINT" pressed into the board: a shadow above-left, a highlight below-right, the letters in --brand-400. */
function Wordmark({ x, y, size }: { x: number; y: number; size: number }) {
  const common = {
    x,
    y,
    fontSize: size,
    textAnchor: "middle" as const,
    style: { fontFamily: "var(--font-quint)", fontWeight: 700, letterSpacing: "-0.055em" },
  };
  return (
    <>
      <text {...common} dx={-0.9} dy={-0.9} fill="#0A2C6B" opacity="0.75">
        QUINT
      </text>
      <text {...common} dx={0.8} dy={0.8} fill={BRAND_300} opacity="0.45">
        QUINT
      </text>
      <text {...common} fill={BRAND_400}>
        QUINT
      </text>
    </>
  );
}

/** Foil blister card, drawn flat: two rows of five clear pockets, each holding a 2:1 QUINT tablet. */
function Blister({ id }: { id: (name: string) => string }) {
  const pockets = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 5; col++) {
      const px = 9 + col * 27;
      const py = 10 + row * 27;
      pockets.push(
        <g key={`${row}-${col}`} transform={`translate(${px} ${py})`}>
          <rect width="24" height="21" rx="7" fill="#7F8DA8" opacity="0.35" transform="translate(1 1.5)" />
          <rect width="24" height="21" rx="7" fill={`url(#${id("pocket")})`} stroke="#fff" strokeOpacity="0.8" strokeWidth="0.8" />
          <rect x="3.5" y="5.5" width="17" height="9" rx="4.5" fill="#123A86" opacity="0.6" transform="translate(0.6 1.2)" />
          <rect x="3.5" y="5.5" width="17" height="9" rx="4.5" fill={`url(#${id("tablet")})`} />
          <rect x="6" y="6.6" width="9" height="2" rx="1" fill="#fff" opacity="0.55" />
          <path d="M4 3.5Q12 1.5 20 3.5" stroke="#fff" strokeOpacity="0.9" strokeWidth="1" fill="none" strokeLinecap="round" />
        </g>,
      );
    }
  }
  return (
    <>
      <rect width={CARD_W} height={CARD_H} rx="5" fill={`url(#${id("foil")})`} />
      <rect x="0.5" y="0.5" width={CARD_W - 1} height={CARD_H - 1} rx="4.5" fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="1" />
      {/* Perforation lines between the two rows and between columns. */}
      <path d={`M4 33.5H${CARD_W - 4}`} stroke="#8A97B0" strokeWidth="0.8" strokeDasharray="2 2" />
      {[1, 2, 3, 4].map((c) => (
        <path key={c} d={`M${7.5 + c * 27} 6V64`} stroke="#8A97B0" strokeWidth="0.6" strokeDasharray="2 2" opacity="0.7" />
      ))}
      {pockets}
      <rect x="9" y="76" width="70" height="3" rx="1.5" fill="#8A97B0" opacity="0.5" />
      <rect x="9" y="84" width="46" height="3" rx="1.5" fill="#8A97B0" opacity="0.35" />
    </>
  );
}

/** Barcode bars as [x, width] in units of the thinnest bar, laid out once at module scope. */
const BARCODE_BARS = (() => {
  const bars: [number, number][] = [];
  let cursor = 0;
  BARCODE.forEach((w, i) => {
    bars.push([cursor, w]);
    cursor += w + (BARCODE[(i + 3) % BARCODE.length] ?? 1);
  });
  return { bars, units: cursor };
})();

function Barcode({ x, y, width, height }: { x: number; y: number; width: number; height: number }) {
  const unit = width / BARCODE_BARS.units;
  return (
    <>
      {BARCODE_BARS.bars.map(([bx, bw]) => (
        <rect key={bx} x={x + bx * unit} y={y} width={bw * unit} height={height} fill="#0B1020" />
      ))}
    </>
  );
}
