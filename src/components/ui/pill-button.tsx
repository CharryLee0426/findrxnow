import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ArrowUpRight } from "./icons";

type Variant = "primary" | "light" | "dark";
type Size = "md" | "lg";

const surface: Record<Variant, string> = {
  primary:
    "bg-gradient-to-b from-brand-500 to-brand-600 text-white shadow-glow hover:from-brand-600 hover:to-brand-700",
  light: "bg-white text-ink shadow-[0_10px_30px_-12px_rgba(0,0,0,0.45)] hover:bg-white/90",
  dark: "bg-ink text-white hover:bg-ink/90",
};

const badge: Record<Variant, string> = {
  primary: "bg-white text-brand-600",
  light: "bg-brand-600 text-white",
  dark: "bg-white text-ink",
};

const sizing: Record<Size, { button: string; badge: string }> = {
  md: { button: "h-12 gap-6 pl-6 pr-1.5 text-sm", badge: "size-9" },
  lg: { button: "h-14 gap-8 pl-7 pr-2 text-[15px]", badge: "size-10" },
};

function classes(variant: Variant, size: Size, extra?: string) {
  return [
    "group inline-flex items-center justify-between rounded-full font-semibold tracking-tight transition-all duration-300",
    "active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60",
    surface[variant],
    sizing[size].button,
    extra,
  ]
    .filter(Boolean)
    .join(" ");
}

function Badge({ variant, size }: { variant: Variant; size: Size }) {
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full transition-transform duration-300 group-hover:rotate-45 ${badge[variant]} ${sizing[size].badge}`}
    >
      <ArrowUpRight className="size-4" strokeWidth={2.2} />
    </span>
  );
}

/** The reference site's signature CTA: a pill with a circular arrow badge on the right. */
export function PillLink({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size; children: ReactNode }) {
  return (
    <Link className={classes(variant, size, className)} {...props}>
      <span>{children}</span>
      <Badge variant={variant} size={size} />
    </Link>
  );
}

export function PillButton({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size; children: ReactNode }) {
  return (
    <button type="button" className={classes(variant, size, className)} {...props}>
      <span>{children}</span>
      <Badge variant={variant} size={size} />
    </button>
  );
}
