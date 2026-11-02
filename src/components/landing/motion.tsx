"use client";

import { motion, type Variants } from "framer-motion";
import type { ReactNode } from "react";

/*
 * Spec §2 motion: whileInView, once, opacity 0→1 and y 24→0 over 0.6 s ease-out, children staggered 0.08 s.
 * The hidden start state is rendered inline by the server; every revealed element carries `data-reveal`, which
 * globals.css (reduced motion) and the landing page's <noscript> style force back to fully visible, so the page is
 * complete without JavaScript and motionless under prefers-reduced-motion.
 */

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const revealItem: Variants = {
  hidden: { opacity: 0, y: 24 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE_OUT } },
};

const revealGroup: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.08 } },
};

const VIEWPORT = { once: true, margin: "0px 0px -10% 0px" } as const;

type RevealTag = "div" | "li" | "ol" | "ul" | "article" | "header" | "p" | "figure";

/** A single element that fades and rises in the first time it scrolls into view. */
export function Reveal({
  as = "div",
  className,
  delay = 0,
  children,
}: {
  as?: RevealTag;
  className?: string;
  delay?: number;
  children: ReactNode;
}) {
  const Component = motion[as];
  return (
    <Component
      data-reveal=""
      className={className}
      initial="hidden"
      whileInView="shown"
      viewport={VIEWPORT}
      variants={{
        hidden: revealItem.hidden,
        shown: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE_OUT, delay } },
      }}
    >
      {children}
    </Component>
  );
}

/** Parent that staggers its `RevealItem` children by 0.08 s once it scrolls into view. */
export function RevealGroup({
  as = "div",
  className,
  children,
}: {
  as?: RevealTag;
  className?: string;
  children: ReactNode;
}) {
  const Component = motion[as];
  return (
    <Component className={className} initial="hidden" whileInView="shown" viewport={VIEWPORT} variants={revealGroup}>
      {children}
    </Component>
  );
}

/** Child of `RevealGroup`; inherits the group's trigger and animates with the stagger. */
export function RevealItem({
  as = "div",
  className,
  children,
}: {
  as?: RevealTag;
  className?: string;
  children: ReactNode;
}) {
  const Component = motion[as];
  return (
    <Component data-reveal="" className={className} variants={revealItem}>
      {children}
    </Component>
  );
}
