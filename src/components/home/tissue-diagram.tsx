import { ArrowRight } from "@/components/ui/icons";
import type { Dictionary } from "@/lib/i18n/dictionaries";

type State = "less" | "more";

const round = (value: number) => Number(value.toFixed(2));
/** Stable 0–1 variation per blood space, so the two panels share one layout. */
const variation = (i: number) => round(((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1);

function polar(radius: number, degrees: number) {
  const angle = (degrees * Math.PI) / 180;
  return { x: round(100 + radius * Math.cos(angle)), y: round(100 + radius * Math.sin(angle)) };
}

/** Blood spaces of the erectile tissue in two rings around the central artery. */
const SPACES = [
  ...Array.from({ length: 6 }, (_, i) => ({ ...polar(34, i * 60), angle: i * 60, inner: true, v: variation(i + 1) })),
  ...Array.from({ length: 12 }, (_, i) => ({ ...polar(66, 15 + i * 30), angle: 15 + i * 30, inner: false, v: variation(i + 7) })),
];

/** Small arteries run through the walls between the inner spaces. */
const BRANCHES = Array.from({ length: 6 }, (_, i) => ({ from: polar(11, 30 + i * 60), to: polar(46, 30 + i * 60) }));

function spaceShape(space: (typeof SPACES)[number], state: State) {
  if (state === "less") {
    return { rx: round(5 + space.v * 2.5), ry: round(2.4 + space.v * 1.2), rotate: space.angle + 90 };
  }
  return space.inner
    ? { rx: round(13.5 + space.v * 1.5), ry: round(12 + space.v * 1.5), rotate: round(space.v * 40) }
    : { rx: round(12.5 + space.v * 2), ry: round(11 + space.v * 1.8), rotate: round(space.angle + space.v * 40) };
}

function TissuePanel({ state, title, caption }: { state: State; title: string; caption: string }) {
  const relaxed = state === "more";
  const id = (name: string) => `tissue-${state}-${name}`;

  return (
    <div className="flex flex-col items-center text-center">
      <p className={`text-[11px] font-bold uppercase tracking-[0.18em] ${relaxed ? "text-heat-300" : "text-brand-300"}`}>{title}</p>
      <svg viewBox="0 0 200 200" className="mt-4 w-full max-w-[240px]" role="img" aria-label={`${title}. ${caption}`}>
        <defs>
          <radialGradient id={id("muscle")}>
            <stop offset="0" stopColor={relaxed ? "#323c96" : "#2b3488"} />
            <stop offset="1" stopColor="#1a2160" />
          </radialGradient>
          <radialGradient id={id("blood")} cx="0.4" cy="0.35">
            <stop offset="0" stopColor="#ffd6bd" />
            <stop offset="0.55" stopColor="#ff8a6b" />
            <stop offset="1" stopColor="#e0457f" />
          </radialGradient>
          <pattern id={id("fibers")} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <line x1="0" y1="0" x2="0" y2="7" stroke="rgba(148,180,255,0.14)" strokeWidth="1" />
          </pattern>
          <marker id={id("arrow")} viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4.5" markerHeight="4.5" orient="auto">
            <path d="M0 0 6 3 0 6Z" fill="#ffd9a4" />
          </marker>
        </defs>

        {relaxed && <circle cx="100" cy="100" r="99" fill="#ff6a3d" opacity="0.08" />}
        <circle cx="100" cy="100" r="92" fill="none" stroke="rgba(148,180,255,0.35)" strokeWidth="3" />
        <circle cx="100" cy="100" r="88" fill={`url(#${id("muscle")})`} />
        <circle cx="100" cy="100" r="88" fill={`url(#${id("fibers")})`} />

        {SPACES.map((space, i) => {
          const { rx, ry, rotate } = spaceShape(space, state);
          return (
            <ellipse
              key={i}
              cx={space.x}
              cy={space.y}
              rx={rx}
              ry={ry}
              transform={`rotate(${rotate} ${space.x} ${space.y})`}
              fill={relaxed ? `url(#${id("blood")})` : "#6a3f86"}
              stroke={relaxed ? "rgba(255,225,205,0.6)" : "rgba(255,170,200,0.35)"}
              strokeWidth={relaxed ? 1 : 0.8}
            />
          );
        })}

        {BRANCHES.map(({ from, to }, i) => (
          <line
            key={i}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            stroke={relaxed ? "#ffd9a4" : "rgba(255,200,170,0.25)"}
            strokeWidth={relaxed ? 1.6 : 1}
            strokeLinecap="round"
            markerEnd={relaxed ? `url(#${id("arrow")})` : undefined}
          />
        ))}

        <circle
          cx="100"
          cy="100"
          r={relaxed ? 8 : 5}
          fill={relaxed ? "#ff8a4c" : "#b8577f"}
          stroke="rgba(255,230,210,0.75)"
          strokeWidth="1.2"
        />
      </svg>
      <p className="mt-3 text-[11px] text-white/50">{caption}</p>
    </div>
  );
}

/**
 * Schematic cross-section of erectile tissue: the same blood spaces with the smooth muscle less and more
 * relaxed. Arrows show direction only — no speeds, volumes or percentages.
 */
export function TissueDiagram({ labels }: { labels: Dictionary["science"]["diagram"] }) {
  return (
    <figure className="reveal">
      <div className="relative overflow-hidden rounded-[2rem] bg-navy-950 px-5 pb-6 pt-8 shadow-float sm:px-8 sm:pb-8 sm:pt-10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_45%,rgba(37,64,170,0.55),transparent_70%)]" />
        <div className="relative grid grid-cols-2 gap-4 sm:gap-8">
          <TissuePanel state="less" title={labels.less} caption={labels.spaces} />
          <TissuePanel state="more" title={labels.more} caption={labels.spaces} />
        </div>
        <ul className="relative mt-7 flex flex-wrap justify-center gap-x-5 gap-y-2 border-t border-white/10 pt-5 text-[11px] font-medium text-white/75">
          <li className="flex items-center gap-2">
            <span className="size-2.5 rounded-sm bg-[#2b3488] ring-1 ring-white/25" />
            {labels.muscle}
          </li>
          <li className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-gradient-to-br from-[#ffd6bd] to-[#e0457f]" />
            {labels.blood}
          </li>
          <li className="flex items-center gap-2">
            <ArrowRight className="size-3.5 text-[#ffd9a4]" strokeWidth={2.2} />
            {labels.flow}
          </li>
        </ul>
      </div>
      <figcaption className="mx-auto mt-3 max-w-md text-center text-xs leading-relaxed text-muted">{labels.caption}</figcaption>
    </figure>
  );
}
