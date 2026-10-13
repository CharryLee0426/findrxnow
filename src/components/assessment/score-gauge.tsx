"use client";

import { useEffect, useId, useState } from "react";
import { SCORE_MAX, SCORE_MIN, SEVERITY_BANDS } from "@/lib/assessment";

const CENTER_X = 120;
const CENTER_Y = 122;
const RADIUS = 100;
const ARC = `M${CENTER_X - RADIUS} ${CENTER_Y} A${RADIUS} ${RADIUS} 0 0 1 ${CENTER_X + RADIUS} ${CENTER_Y}`;

/** Semicircle gauge over the SHIM range; the knob sweeps from 5 to the score on mount. */
export function ScoreGauge({ score, label, caption }: { score: number; label: string; caption: string }) {
  const gradientId = useId();
  const [shown, setShown] = useState(SCORE_MIN);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(score));
    return () => cancelAnimationFrame(frame);
  }, [score]);

  const rotation = ((shown - SCORE_MIN) / (SCORE_MAX - SCORE_MIN)) * 180;
  const boundaries = SEVERITY_BANDS.slice(0, -1).map((band) => band.max + 0.5);

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[300px]">
        <svg viewBox="0 0 240 136" className="w-full" aria-hidden="true">
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#f0597a" />
              <stop offset="0.3" stopColor="#ff8a4c" />
              <stop offset="0.55" stopColor="#fbbf24" />
              <stop offset="0.8" stopColor="#5b8bff" />
              <stop offset="1" stopColor="#10b981" />
            </linearGradient>
          </defs>
          <path d={ARC} fill="none" stroke="#eef1f6" strokeWidth="18" strokeLinecap="round" />
          <path d={ARC} fill="none" stroke={`url(#${gradientId})`} strokeWidth="18" strokeLinecap="round" opacity="0.9" />
          {boundaries.map((value) => {
            const angle = Math.PI - ((value - SCORE_MIN) / (SCORE_MAX - SCORE_MIN)) * Math.PI;
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            return (
              <line
                key={value}
                x1={(CENTER_X + cos * (RADIUS - 9)).toFixed(2)}
                y1={(CENTER_Y - sin * (RADIUS - 9)).toFixed(2)}
                x2={(CENTER_X + cos * (RADIUS + 9)).toFixed(2)}
                y2={(CENTER_Y - sin * (RADIUS + 9)).toFixed(2)}
                stroke="#ffffff"
                strokeWidth="2.5"
              />
            );
          })}
          <g
            style={{
              transform: `rotate(${rotation}deg)`,
              transformOrigin: `${CENTER_X}px ${CENTER_Y}px`,
              transition: "transform 1.4s cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <circle cx={CENTER_X - RADIUS} cy={CENTER_Y} r="13" fill="#ffffff" stroke="#0b1020" strokeWidth="3" />
            <circle cx={CENTER_X - RADIUS} cy={CENTER_Y} r="4.5" fill="#0b1020" />
          </g>
        </svg>
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
          <span className="font-display text-[56px] font-extrabold leading-none tracking-[-0.06em] text-ink tabular-nums">
            {score}
            <span className="ml-1 text-xl font-bold tracking-tight text-muted">/ {SCORE_MAX}</span>
          </span>
        </div>
      </div>
      <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.2em] text-muted">{label}</p>
      <p className="mt-1 text-[11px] text-muted/80">{caption}</p>
    </div>
  );
}
