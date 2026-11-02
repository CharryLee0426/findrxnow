"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

/** Submit button for the plan card's server-action forms: disabled with a pending label while the redirect runs. */
export function PlanSubmit({
  children,
  pendingLabel,
  variant = "primary",
}: {
  children: ReactNode;
  pendingLabel: string;
  variant?: "primary" | "secondary";
}) {
  const { pending } = useFormStatus();
  const styles =
    variant === "primary"
      ? "bg-gradient-to-b from-brand-500 to-brand-600 text-white shadow-glow hover:from-brand-600 hover:to-brand-700"
      : "bg-white text-ink ring-1 ring-line hover:bg-canvas";
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={`inline-flex min-h-12 w-full items-center justify-center rounded-full px-6 text-[15px] font-semibold tracking-tight transition-all duration-200 active:scale-[0.98] disabled:cursor-wait disabled:opacity-70 sm:w-auto ${styles}`}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
