"use client";

import { Bolt, Clock, Sparkle, Utensils } from "@/components/ui/icons";
import { useInView } from "@/components/ui/use-in-view";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";

type CompetitorKey = "viagra" | "cialis" | "levitra";

const VIEW_W = 640;
const VIEW_H = 270;
const PLOT = { left: 18, right: 622, top: 34, bottom: 228 };
const TICK_HOURS = [0, 0.25, 1, 4, 12, 24, 36];

/** Illustrative effect-over-time curves: [hours after dose, relative effect 0–1]. */
const SERIES: Array<{ key: CompetitorKey; color: string; points: Array<[number, number]>; label: [number, number] }> = [
  {
    key: "levitra",
    color: "#22b5a6",
    points: [[0, 0], [0.25, 0.1], [0.5, 0.55], [0.8, 0.74], [1, 0.76], [2, 0.62], [4, 0.32], [6, 0.06], [8, 0], [12, 0]],
    label: [0.75, 0.74],
  },
  {
    key: "viagra",
    color: "#3b6cf6",
    points: [[0, 0], [0.25, 0.04], [0.5, 0.3], [1, 0.82], [1.6, 0.8], [2.6, 0.58], [4, 0.3], [5.5, 0.06], [7, 0], [12, 0]],
    label: [1.7, 0.8],
  },
  {
    key: "cialis",
    color: "#8b5cf6",
    points: [[0, 0], [0.25, 0], [0.5, 0.05], [1, 0.24], [2, 0.52], [4, 0.68], [12, 0.66], [24, 0.56], [36, 0.4]],
    label: [8, 0.67],
  },
];

const VIGOR: Array<[number, number]> = [
  [0, 0], [0.06, 0.18], [0.14, 0.62], [0.25, 0.9], [0.6, 0.95], [1, 0.96], [4, 0.96], [12, 0.95], [24, 0.93], [36, 0.9],
];

function xFor(hours: number) {
  const step = (PLOT.right - PLOT.left) / (TICK_HOURS.length - 1);
  for (let i = 1; i < TICK_HOURS.length; i++) {
    if (hours <= TICK_HOURS[i]) {
      const k = (hours - TICK_HOURS[i - 1]) / (TICK_HOURS[i] - TICK_HOURS[i - 1]);
      return PLOT.left + step * (i - 1 + k);
    }
  }
  return PLOT.right;
}

const yFor = (effect: number) => PLOT.bottom - effect * (PLOT.bottom - PLOT.top);

/** Monotone cubic interpolation (no overshoot below the baseline or above the plateau). */
function monotonePath(data: Array<[number, number]>) {
  const p = data.map(([h, e]) => [xFor(h), yFor(e)] as const);
  const n = p.length;
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = p[i + 1][0] - p[i][0];
    slope[i] = (p[i + 1][1] - p[i][1]) / dx[i];
  }
  const tangent: number[] = new Array(n);
  tangent[0] = slope[0];
  tangent[n - 1] = slope[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (slope[i - 1] * slope[i] <= 0) {
      tangent[i] = 0;
    } else {
      const common = dx[i - 1] + dx[i];
      tangent[i] = (3 * common) / ((common + dx[i]) / slope[i - 1] + (common + dx[i - 1]) / slope[i]);
    }
  }
  let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${(p[i][0] + h).toFixed(1)},${(p[i][1] + h * tangent[i]).toFixed(1)} ${(p[i + 1][0] - h).toFixed(1)},${(
      p[i + 1][1] -
      h * tangent[i + 1]
    ).toFixed(1)} ${p[i + 1][0].toFixed(1)},${p[i + 1][1].toFixed(1)}`;
  }
  return d;
}

const pct = (value: number, total: number) => `${(value / total) * 100}%`;

const vigorPath = monotonePath(VIGOR);
const vigorArea = `${vigorPath} L${PLOT.right},${PLOT.bottom} L${PLOT.left},${PLOT.bottom} Z`;
const seriesPaths = SERIES.map((s) => ({ ...s, d: monotonePath(s.points) }));
const LEGEND_ICONS = [Bolt, Sparkle, Clock, Utensils];

export function ComparisonChart({ labels }: { labels: Dictionary["comparison"]["chart"] }) {
  const [ref, inView] = useInView<HTMLDivElement>();

  return (
    <div ref={ref} className="mt-10 grid gap-8 lg:grid-cols-[1fr_250px] lg:items-center">
      <div>
        <div className="relative w-full" style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }}>
          <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
            <defs>
              <linearGradient id="cc-vigor" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#22b5a6" />
                <stop offset="0.35" stopColor="#3b6cf6" />
                <stop offset="1" stopColor="#6d5cf6" />
              </linearGradient>
              <linearGradient id="cc-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#5b8bff" stopOpacity="0.28" />
                <stop offset="1" stopColor="#5b8bff" stopOpacity="0" />
              </linearGradient>
              <clipPath id="cc-reveal">
                <rect
                  x="0"
                  y="0"
                  width={VIEW_W}
                  height={VIEW_H}
                  style={{
                    transformBox: "fill-box",
                    transformOrigin: "left",
                    transform: `scaleX(${inView ? 1 : 0})`,
                    transition: "transform 1.8s cubic-bezier(0.22,1,0.36,1)",
                  }}
                />
              </clipPath>
            </defs>

            {TICK_HOURS.map((hours) => (
              <line
                key={hours}
                x1={xFor(hours)}
                x2={xFor(hours)}
                y1={PLOT.top - 10}
                y2={PLOT.bottom}
                stroke="#e3e7ef"
                strokeDasharray="3 4"
              />
            ))}
            <line x1={PLOT.left} x2={PLOT.right} y1={PLOT.bottom} y2={PLOT.bottom} stroke="#cfd5e2" />

            <g clipPath="url(#cc-reveal)">
              <path d={vigorArea} fill="url(#cc-area)" />
              {seriesPaths.map((s) => (
                <path key={s.key} d={s.d} fill="none" stroke={s.color} strokeWidth="2.5" strokeDasharray="6 5" strokeLinecap="round" />
              ))}
              <path d={vigorPath} fill="none" stroke="url(#cc-vigor)" strokeWidth="5" strokeLinecap="round" />
            </g>
            <circle cx={PLOT.left} cy={PLOT.bottom} r="7" fill="#fff" stroke="#3b6cf6" strokeWidth="2" />
          </svg>

          {seriesPaths.map((s) => (
            <span
              key={s.key}
              className="absolute -translate-x-1/2 -translate-y-[130%] whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-ink transition-opacity duration-700"
              style={{
                left: pct(xFor(s.label[0]), VIEW_W),
                top: pct(yFor(s.label[1]), VIEW_H),
                opacity: inView ? 1 : 0,
                transitionDelay: "1.1s",
                boxShadow: `0 0 0 1px ${s.color}, 0 4px 14px -4px rgba(15,23,42,0.25)`,
              }}
            >
              {labels.series[s.key]}
            </span>
          ))}
          <span
            className="absolute -translate-x-1/2 -translate-y-[135%] whitespace-nowrap rounded-full bg-ink px-3 py-1 text-[11px] font-bold text-white shadow-lg transition-opacity duration-700"
            style={{ left: pct(xFor(24), VIEW_W), top: pct(yFor(0.93), VIEW_H), opacity: inView ? 1 : 0, transitionDelay: "1.4s" }}
          >
            {labels.series.vigor}
          </span>
        </div>

        <div className="relative mt-3 h-5 text-[11px] font-bold text-ink">
          {TICK_HOURS.map((hours, i) => (
            <span key={hours} className="absolute -translate-x-1/2" style={{ left: pct(xFor(hours), VIEW_W) }}>
              {labels.ticks[i]}
            </span>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
          <span>↑ {labels.axisEffect}</span>
          <span>{labels.axisTime} →</span>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl bg-canvas p-5 ring-1 ring-line">
          <p className="flex items-center gap-2 text-[13px] font-bold text-ink">
            <span className="size-2.5 rounded-full bg-gradient-to-r from-teal-400 to-brand-500" />
            {labels.legendTitle}
          </p>
          <ul className="mt-3 space-y-2.5">
            {labels.legend.map((item, i) => {
              const Icon = LEGEND_ICONS[i];
              return (
                <li key={item} className="flex items-center gap-2.5 text-[13px] text-ink-soft">
                  <Icon className="size-4 text-brand-600" />
                  {item}
                </li>
              );
            })}
          </ul>
        </div>
        <ul className="space-y-1.5 px-1">
          {SERIES.map((s) => (
            <li key={s.key} className="flex items-center gap-2 text-[12px] text-ink-soft">
              <span className="size-2 rounded-full" style={{ backgroundColor: s.color }} />
              <span className="font-semibold text-ink">{labels.series[s.key]}</span>
              <span className="text-muted">({labels.seriesNotes[s.key]})</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
