"use client";

import { useEffect, useState } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";

const CELLS = [
  [-52, -38, 20],
  [8, -66, -30],
  [58, -30, 45],
  [-70, 18, 70],
  [-18, 4, 10],
  [42, 30, -15],
  [-40, 62, 35],
  [24, 70, -50],
  [76, 48, 25],
  [-82, -20, -40],
  [-8, -30, 60],
  [62, -68, 5],
  [-56, -78, -20],
  [10, 38, 80],
] as const;

/** Rounded so server and browser Math.cos/sin agree during hydration. */
const STRIATIONS = Array.from({ length: 48 }, (_, i) => {
  const angle = (i / 48) * Math.PI * 2;
  const point = (r: number) => [(200 + Math.cos(angle) * r).toFixed(2), (200 + Math.sin(angle) * r).toFixed(2)];
  const [x1, y1] = point(70);
  const [x2, y2] = point(148);
  return { x1, y1, x2, y2 };
});

/** Artery cross-section that alternates between a constricted and a relaxed (dilated) state. */
export function VesselDiagram({ labels }: { labels: Dictionary["science"]["diagram"] }) {
  const [dilated, setDilated] = useState(true);
  const [autoplay, setAutoplay] = useState(true);

  useEffect(() => {
    if (!autoplay || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setDilated((value) => !value), 3400);
    return () => window.clearInterval(id);
  }, [autoplay]);

  const choose = (value: boolean) => {
    setAutoplay(false);
    setDilated(value);
  };

  return (
    <figure className="reveal">
      <div className="relative aspect-square w-full overflow-hidden rounded-[2rem] bg-navy-950 shadow-float">
        <div className="absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_50%,rgba(37,64,170,0.55),transparent_70%)]" />
        <div className="absolute inset-0 bg-scanlines opacity-60" />

        <svg viewBox="0 0 400 400" className="absolute inset-0 size-full" role="img" aria-label={labels.caption}>
          <defs>
            <radialGradient id="vd-halo">
              <stop offset="0.55" stopColor="#ff6a3d" stopOpacity="0.35" />
              <stop offset="1" stopColor="#ff6a3d" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="vd-muscle">
              <stop offset="0.5" stopColor="#1d2a66" />
              <stop offset="1" stopColor="#121a45" />
            </radialGradient>
            <radialGradient id="vd-cool">
              <stop offset="0" stopColor="#4b5fe0" />
              <stop offset="1" stopColor="#262a8a" />
            </radialGradient>
            <radialGradient id="vd-warm">
              <stop offset="0" stopColor="#ffd9a4" />
              <stop offset="0.45" stopColor="#ff7a45" />
              <stop offset="1" stopColor="#d6457f" />
            </radialGradient>
          </defs>

          <circle
            cx="200"
            cy="200"
            r="196"
            fill="url(#vd-halo)"
            style={{ opacity: dilated ? 1 : 0, transition: "opacity 1.2s ease" }}
          />
          <circle cx="200" cy="200" r="168" fill="none" stroke="rgba(148,180,255,0.18)" strokeDasharray="2 7" />
          <circle cx="200" cy="200" r="152" fill="url(#vd-muscle)" stroke="rgba(148,180,255,0.3)" strokeWidth="1.5" />
          {STRIATIONS.map((line, i) => (
            <line key={i} {...line} stroke="rgba(148,180,255,0.12)" strokeWidth="1" />
          ))}

          <g
            style={{
              transform: `scale(${dilated ? 1 : 0.56})`,
              transformOrigin: "200px 200px",
              transition: "transform 1.3s cubic-bezier(0.22,1,0.36,1)",
            }}
          >
            <circle cx="200" cy="200" r="124" fill="url(#vd-cool)" />
            <circle
              cx="200"
              cy="200"
              r="124"
              fill="url(#vd-warm)"
              style={{ opacity: dilated ? 1 : 0, transition: "opacity 1.3s ease" }}
            />
            <circle cx="200" cy="200" r="124" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
            {CELLS.map(([x, y, rotation], i) => (
              <g key={i} transform={`translate(${200 + x} ${200 + y}) rotate(${rotation})`}>
                <g className="animate-cell-drift" style={{ animationDelay: `${-i * 0.37}s` }}>
                  <ellipse rx="11" ry="7" fill={dilated ? "#ffe6cf" : "#9aa8ff"} opacity="0.85" />
                  <ellipse rx="5.5" ry="3" fill={dilated ? "#ff9a6a" : "#5a68d8"} opacity="0.9" />
                </g>
              </g>
            ))}
          </g>
        </svg>

        <div
          className="absolute left-4 top-4 flex rounded-full bg-white/10 p-1 text-[11px] font-semibold text-white ring-1 ring-white/15 backdrop-blur-md"
          role="group"
        >
          {[false, true].map((value) => (
            <button
              key={String(value)}
              type="button"
              aria-pressed={dilated === value}
              onClick={() => choose(value)}
              className={`rounded-full px-3 py-1.5 transition-colors ${
                dilated === value ? "bg-white text-ink" : "text-white/70 hover:text-white"
              }`}
            >
              {value ? labels.after : labels.before}
            </button>
          ))}
        </div>

        <div className="absolute right-4 top-[22%] flex items-center gap-2 text-[11px] font-medium text-white/75">
          <span className="h-px w-8 bg-white/40" />
          {labels.muscle}
        </div>
        <div className="absolute bottom-[24%] left-4 flex items-center gap-2 text-[11px] font-medium text-white/75">
          {labels.flow}
          <span className="h-px w-8 bg-white/40" />
        </div>
        <div
          className="absolute bottom-5 left-1/2 rounded-full bg-gradient-to-r from-[#d6457f] to-heat-500 px-4 py-1.5 font-display text-sm font-bold text-white shadow-[0_10px_30px_-10px_rgba(255,106,61,0.9)] transition-all duration-700"
          style={{ opacity: dilated ? 1 : 0, transform: `translate(-50%, ${dilated ? 0 : 8}px)` }}
        >
          {labels.flowIncrease}
        </div>
      </div>
      <figcaption className="mt-3 text-center text-xs text-muted">{labels.caption}</figcaption>
    </figure>
  );
}
