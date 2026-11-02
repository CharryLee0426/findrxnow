// QUINT tablet mark (spec §4): oblong 2:1 tablet in --brand-500 with a --brand-300 top highlight,
// bevelled edge, soft specular and a debossed Geist Bold "Q" (vector outlines, 55 % of tablet height).
// Same art as public/brand/quint-tablet.svg (generated together). Server-safe: no "use client" needed.
import { useId } from "react";

const FACE = "M138 6H374A118 118 0 0 1 374 242H138A118 118 0 0 1 138 6Z";
const SIDE = "M138 16H374A118 118 0 0 1 374 252H138A118 118 0 0 1 138 16Z";
const INNER = "M138 18H374A106 106 0 0 1 374 230H138A106 106 0 0 1 138 18Z";
/** Geist Bold "Q" outline, centred on the tablet face. */
const Q =
  "M310.98 198.55L288.63 198.55L278.80 186.22Q274.68 188.18 268.87 189.26Q263.06 190.33 256.09 190.33L256.09 190.33Q237.32 190.33 223.55 181.84Q209.78 173.35 202.27 158.42Q194.77 143.49 194.77 124.18L194.77 124.18Q194.77 105.23 201.83 90.21Q208.89 75.19 222.57 66.43Q236.24 57.67 256.09 57.67L256.09 57.67Q275.93 57.67 289.61 66.43Q303.29 75.19 310.26 90.21Q317.23 105.23 317.23 124.18L317.23 124.18Q317.23 141.88 311.25 155.29Q305.26 168.70 294.17 177.64L294.17 177.64L310.98 198.55ZM256.09 167.45L256.09 167.45Q258.41 167.45 260.38 167.18Q262.35 166.91 264.13 166.19L264.13 166.19L246.43 144.56L268.96 144.56L278.26 156.90Q283.62 151.89 286.39 143.93Q289.17 135.98 289.17 124.18L289.17 124.18Q289.17 112.56 285.68 102.63Q282.19 92.71 274.86 86.63Q267.53 80.55 256.09 80.55L256.09 80.55Q244.47 80.55 237.14 86.63Q229.81 92.71 226.32 102.63Q222.83 112.56 222.83 124.18L222.83 124.18Q222.83 135.62 226.32 145.54Q229.81 155.47 237.23 161.46Q244.65 167.45 256.09 167.45Z";
/** Everything except the Q (even-odd) — drives the inset shadow and lit lower wall inside the glyph. */
const Q_CUTOUT = `M0 0H512V256H0Z${Q}`;

export type QuintTabletMarkProps = {
  className?: string;
  /** Accessible name. When omitted the mark is decorative (aria-hidden). */
  title?: string;
  /** Prefix for gradient/clip/filter ids. Defaults to a React-generated id unique per instance. */
  idPrefix?: string;
};

export function QuintTabletMark({ className, title, idPrefix }: QuintTabletMarkProps) {
  const reactId = useId();
  const p = `${idPrefix ?? `qtm${reactId}`}-`.replace(/[^A-Za-z0-9_-]/g, "");
  const titleId = `${p}title`;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 256"
      fill="none"
      className={className}
      role={title ? "img" : undefined}
      aria-labelledby={title ? titleId : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {title ? <title id={titleId}>{title}</title> : null}
      <defs>
        <linearGradient id={`${p}side`} x1={0} y1={124} x2={0} y2={252} gradientUnits="userSpaceOnUse">
          <stop offset={0} stopColor="#1D5FD4" />
          <stop offset={0.7} stopColor="#103F9E" />
          <stop offset={1} stopColor="#0A2C77" />
        </linearGradient>
        <linearGradient id={`${p}sideShade`} x1={20} y1={0} x2={492} y2={0} gradientUnits="userSpaceOnUse">
          <stop offset={0} stopColor="#03163F" stopOpacity={0.55} />
          <stop offset={0.22} stopColor="#03163F" stopOpacity={0} />
          <stop offset={0.6} stopColor="#8FD0FF" stopOpacity={0.12} />
          <stop offset={0.82} stopColor="#03163F" stopOpacity={0} />
          <stop offset={1} stopColor="#03163F" stopOpacity={0.55} />
        </linearGradient>
        <linearGradient id={`${p}bevel`} x1={0} y1={6} x2={0} y2={242} gradientUnits="userSpaceOnUse">
          <stop offset={0} stopColor="#D4F0FF" />
          <stop offset={0.16} stopColor="#8FD0FF" />
          <stop offset={0.5} stopColor="#3C8CFF" />
          <stop offset={0.84} stopColor="#1D63E2" />
          <stop offset={1} stopColor="#1550C2" />
        </linearGradient>
        <linearGradient id={`${p}face`} x1={0} y1={18} x2={0} y2={230} gradientUnits="userSpaceOnUse">
          <stop offset={0} stopColor="#7DC0FF" />
          <stop offset={0.3} stopColor="#3F8DFF" />
          <stop offset={0.62} stopColor="#2B7FFF" />
          <stop offset={1} stopColor="#2A7BFA" />
        </linearGradient>
        <radialGradient id={`${p}dome`} cx={256} cy={105.12} r={236} gradientTransform="matrix(1 0 0 0.5 0 52.56)" gradientUnits="userSpaceOnUse">
          <stop offset={0} stopColor="#FFFFFF" stopOpacity={0.08} />
          <stop offset={0.62} stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset={1} stopColor="#0A3A9A" stopOpacity={0.38} />
        </radialGradient>
        <radialGradient id={`${p}spec`} cx={237.12} cy={41.4} r={188.8} gradientTransform="matrix(1 0 0 0.13 0 36.02)" gradientUnits="userSpaceOnUse">
          <stop offset={0} stopColor="#FFFFFF" stopOpacity={0.55} />
          <stop offset={0.5} stopColor="#FFFFFF" stopOpacity={0.2} />
          <stop offset={1} stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${p}rimIn`} x1={0} y1={18} x2={0} y2={230} gradientUnits="userSpaceOnUse">
          <stop offset={0} stopColor="#FFFFFF" stopOpacity={0.7} />
          <stop offset={0.35} stopColor="#FFFFFF" stopOpacity={0.08} />
          <stop offset={0.65} stopColor="#0A2F80" stopOpacity={0.08} />
          <stop offset={1} stopColor="#0A2F80" stopOpacity={0.55} />
        </linearGradient>
        <linearGradient id={`${p}rimOut`} x1={0} y1={6} x2={0} y2={252} gradientUnits="userSpaceOnUse">
          <stop offset={0} stopColor="#EAF7FF" stopOpacity={0.9} />
          <stop offset={0.3} stopColor="#8FD0FF" stopOpacity={0.15} />
          <stop offset={0.9} stopColor="#5AA6FF" stopOpacity={0.35} />
          <stop offset={1} stopColor="#5AA6FF" stopOpacity={0.1} />
        </linearGradient>
        <linearGradient id={`${p}qFloor`} x1={0} y1={59.1} x2={0} y2={188.9} gradientUnits="userSpaceOnUse">
          <stop offset={0} stopColor="#1550C4" />
          <stop offset={1} stopColor="#2A78F4" />
        </linearGradient>
        <clipPath id={`${p}qClip`}>
          <path d={Q} />
        </clipPath>
        <filter id={`${p}qBlur`} x={0} y={0} width={512} height={256} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation={2.86} />
        </filter>
      </defs>
      <path d={SIDE} fill={`url(#${p}side)`} />
      <path d={SIDE} fill={`url(#${p}sideShade)`} />
      <path d={FACE} fill={`url(#${p}bevel)`} />
      <path d={INNER} fill={`url(#${p}face)`} />
      <path d={INNER} fill={`url(#${p}dome)`} />
      <path d={Q} fill="#0A3591" fillOpacity={0.35} transform="translate(0 -1.04)" />
      <path d={Q} fill={`url(#${p}qFloor)`} />
      <g clipPath={`url(#${p}qClip)`}>
        <path d={Q_CUTOUT} fill="#021645" fillOpacity={0.62} fillRule="evenodd" filter={`url(#${p}qBlur)`} transform="translate(0.78 3.89)" />
        <path d={Q_CUTOUT} fill="#D2ECFF" fillOpacity={0.6} fillRule="evenodd" transform="translate(0 -1.82)" />
      </g>
      <path d={INNER} fill={`url(#${p}spec)`} />
      <path d={INNER} stroke={`url(#${p}rimIn)`} strokeWidth={1.89} />
      <path d={FACE} stroke={`url(#${p}rimOut)`} strokeWidth={1.42} />
    </svg>
  );
}
