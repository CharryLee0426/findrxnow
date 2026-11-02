"use client";

import { animate, motion, useInView, useMotionValue, useTransform } from "framer-motion";
import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

const COUNT_EASE: [number, number, number, number] = [0.25, 0.1, 0.25, 1];

/**
 * Spec §2: a stat numeral that counts up from 0 over 1.2 s the first time it scrolls into view, keeping the
 * value's decimals ("5.2", "56.5"). An optional suffix (unit or comparison) fades in with it but doesn't count.
 * The opacity sits on the element that also carries any background-clip:text gradient (pass it as className):
 * a fading child inside a clipped parent would paint nothing. The server renders the final value; with
 * JavaScript the numeral stays hidden (opacity 0, `data-reveal`) until the count starts, so there is no 5.2 → 0
 * flash, and the reduced-motion and no-JS overrides show the final value. Visual only: callers put the exact
 * value in screen-reader text.
 */
export function CountUp({
  value,
  suffix,
  className = "",
  suffixClassName = "",
}: {
  value: string;
  /** Static text after the number (unit, comparison), revealed together with it. */
  suffix?: string;
  className?: string;
  suffixClassName?: string;
}) {
  const decimals = value.split(".")[1]?.length ?? 0;
  const target = Number(value);
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = usePrefersReducedMotion() === true;
  const count = useMotionValue(target);
  const shown = useTransform(count, (v) => v.toFixed(decimals));

  useEffect(() => {
    if (reduce) {
      count.set(target);
      return;
    }
    if (!inView) return;
    count.set(0);
    const controls = animate(count, target, { duration: 1.2, ease: COUNT_EASE });
    return () => controls.stop();
  }, [inView, reduce, count, target]);

  const tail = suffix ? <span className={suffixClassName}>{suffix}</span> : null;

  if (!Number.isFinite(target))
    return (
      <span className={className}>
        {value}
        {tail}
      </span>
    );

  return (
    <motion.span
      ref={ref}
      data-reveal=""
      className={`tabular-nums ${className}`}
      initial={{ opacity: 0 }}
      animate={inView || reduce ? { opacity: 1 } : undefined}
      transition={{ duration: reduce ? 0 : 0.25 }}
    >
      <motion.span>{shown}</motion.span>
      {tail}
    </motion.span>
  );
}
