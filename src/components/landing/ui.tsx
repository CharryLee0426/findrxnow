import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

/*
 * Landing-page building blocks (spec §2 components). All styling comes from the classes in globals.css
 * (.q-section, .q-container, .q-eyebrow, .btn-primary, .btn-secondary, .q-badge, .glass-card).
 */

/** A full-width band: --section-y padding, noise overlay, alternating --bg-0 / --bg-1 surface. */
export function Section({
  id,
  band = 0,
  className = "",
  containerClassName = "",
  labelledBy,
  children,
}: {
  id?: string;
  band?: 0 | 1;
  className?: string;
  containerClassName?: string;
  labelledBy?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={`q-section ${band === 1 ? "bg-bg-1" : "bg-bg-0"} ${className}`}
    >
      <div className={`q-container ${containerClassName}`}>{children}</div>
    </section>
  );
}

/** Mono uppercase label with a 6 px --brand-400 dot, e.g. "● 05 ACTIVES · SUBLINGUAL". */
export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`q-eyebrow ${className}`}>{children}</p>;
}

/** Pill badge: rgba(43,127,255,0.15) fill, --brand-300 text, 13 px mono. */
export function Badge({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`q-badge ${className}`}>{children}</span>;
}

/** 52 px pill link. `primary` is the blue gradient CTA, `secondary` the transparent hairline button. */
export function ButtonLink({
  variant = "primary",
  className = "",
  children,
  ...props
}: ComponentProps<typeof Link> & { variant?: "primary" | "secondary"; children: ReactNode }) {
  return (
    <Link className={`${variant === "primary" ? "btn-primary" : "btn-secondary"} ${className}`} {...props}>
      {children}
    </Link>
  );
}
