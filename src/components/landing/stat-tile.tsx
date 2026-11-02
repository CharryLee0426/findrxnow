"use client";

import { animate, motion, useInView, useMotionValue, useTransform } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

/*
 * Spec §5 StatTile: glass card, 32 px padding, numeral at the stat scale, label at H3 size in --text-2, sub at body
 * size. With `countUp`, a numeric value counts from 0 over 1.2 s the first time the tile enters the viewport;
 * non-numeric values ("Instant") fade in instead.
 *
 * The server HTML always carries the final value. The numeral is rendered with an inline `opacity: 0` and
 * `data-reveal`, so with JavaScript it stays hidden until the count starts (no visible 7 → 0 flash), while the
 * landing page's <noscript> style and the reduced-motion rule in globals.css force it back to fully visible.
 * Under reduced motion the count is skipped and the final value is shown as is.
 */

export type StatTileProps = {
  value: string | number;
  label: string;
  sub: string;
  countUp?: boolean;
  /** Optional decorative icon, shown in a small chip at the end of the label row. */
  icon?: ReactNode;
  className?: string;
};

const NUMERIC = /^\d+(?:\.\d+)?$/;
const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
/* Gentler than EASE_OUT so each step of a short count (0 → 7) stays readable. */
const COUNT_EASE: [number, number, number, number] = [0.25, 0.1, 0.25, 1];
const VIEWPORT = { once: true } as const;

/*
 * Stat scale (56 → 96 px), capped by the tile's own width so the longest numeral ("Inmediato") never overflows:
 * Geist 700 at -0.04em tracking sets "Inmediato" at ~4.5 em, so 20.5 cqw keeps it within ~93 % of the content box.
 */
const NUMERAL_SIZE = "min(var(--text-stat), 20.5cqw)";

export function StatTile({ value, label, sub, countUp = false, icon, className = "" }: StatTileProps) {
  const text = String(value).trim();
  const numeric = NUMERIC.test(text);
  const target = numeric ? Number(text) : 0;
  const decimals = numeric ? (text.split(".")[1]?.length ?? 0) : 0;

  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, VIEWPORT);
  const reduceMotion = usePrefersReducedMotion() === true;

  const count = useMotionValue(target);
  const shown = useTransform(count, (v) => v.toFixed(decimals));
  const counts = countUp && numeric;

  useEffect(() => {
    if (reduceMotion) {
      // Reduced motion (also when switched on mid-count): show the final value, no animation.
      count.set(target);
      return;
    }
    if (!inView || !counts) return;
    count.set(0);
    const controls = animate(count, target, { duration: 1.2, ease: COUNT_EASE });
    return () => controls.stop();
  }, [inView, counts, reduceMotion, count, target]);

  const transition = reduceMotion
    ? { duration: 0 }
    : counts
      ? { duration: 0.25, ease: EASE_OUT }
      : { duration: 0.6, ease: EASE_OUT, delay: 0.1 };

  return (
    <div className={`glass-card @container relative isolate flex h-full flex-col overflow-hidden p-8 ${className}`}>
      {/* Decorative: a hairline highlight along the top edge and a soft blue bloom behind the numeral. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-8 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(143,208,255,0.55),transparent)]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-20 -top-28 -z-10 size-80 rounded-full bg-[radial-gradient(closest-side,rgba(43,127,255,0.18),transparent)]"
      />

      <p className="text-stat font-quint tabular-nums text-text-1" style={{ fontSize: NUMERAL_SIZE }}>
        <span className="sr-only">{text}</span>
        <motion.span
          ref={ref}
          aria-hidden="true"
          data-reveal=""
          className="inline-block whitespace-nowrap bg-[linear-gradient(180deg,#ffffff_10%,#b9dcff_95%)] bg-clip-text pb-[0.06em] text-transparent"
          initial={{ opacity: 0, y: counts ? 0 : 12 }}
          animate={inView ? { opacity: 1, y: 0 } : undefined}
          transition={transition}
        >
          {counts ? shown : text}
        </motion.span>
      </p>

      <div className="mt-3 flex items-center justify-between gap-4">
        <p className="text-h3 text-text-2">{label}</p>
        {icon ? (
          <span
            aria-hidden="true"
            className="grid size-11 shrink-0 place-items-center rounded-full border border-hairline bg-[rgba(43,127,255,0.1)] text-quint-300 [&>svg]:size-5"
          >
            {icon}
          </span>
        ) : null}
      </div>
      <p className="mt-6 border-t border-hairline pt-5 text-body text-text-2">{sub}</p>
    </div>
  );
}
