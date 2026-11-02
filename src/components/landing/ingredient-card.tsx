import type { ComponentType, SVGProps } from "react";
import { Badge } from "@/components/landing/ui";

/*
 * Spec §4 / §5 IngredientCard: one of the five QUINT actives. Glass card with a Lucide icon, a mono eyebrow
 * ("01 · SILDENAFIL"), the "Active ingredient in …" reference, an H3 title, body copy and a chip bottom-right.
 * `highlighted` (dapoxetine, the fifth active) adds a solid NEW badge and a 1 px --brand-400 border.
 */

export type IngredientCardProps = {
  /** 1-based position in the formulation, printed as "01"–"05". */
  index: number;
  name: string;
  /** Brand the active is also found in; empty (oxytocin) hides the line. */
  activeIn: string;
  /** Localized "Active ingredient in". */
  activeInLabel: string;
  title: string;
  body: string;
  chip: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  highlighted?: boolean;
  /** Localized "NEW". */
  newBadge?: string;
  className?: string;
};

export function IngredientCard({
  index,
  name,
  activeIn,
  activeInLabel,
  title,
  body,
  chip,
  icon: Icon,
  highlighted = false,
  newBadge,
  className = "",
}: IngredientCardProps) {
  const showNew = highlighted && Boolean(newBadge);
  // Dapoxetine's chip is also "NEW": the solid badge already says it, so the chip is not printed a second time.
  const showChip = Boolean(chip) && !(showNew && chip.trim().toLowerCase() === newBadge?.trim().toLowerCase());
  const number = String(index).padStart(2, "0");

  return (
    <article
      className={`glass-card relative flex h-full flex-col overflow-hidden p-6 sm:p-7 lg:p-8 ${
        highlighted
          ? "border-quint-400 bg-[radial-gradient(120%_90%_at_100%_0%,rgba(43,127,255,0.20),transparent_60%)] shadow-[0_0_48px_rgba(43,127,255,0.18)] hover:shadow-[var(--glow)]"
          : ""
      } ${className}`}
    >
      <div className="flex min-h-[58px] items-center gap-4">
        <span
          aria-hidden="true"
          className={`flex size-12 flex-none items-center justify-center rounded-[14px] border ${
            highlighted
              ? "border-quint-400/60 bg-quint-500/20 text-quint-300"
              : "border-quint-400/25 bg-quint-500/10 text-quint-300"
          }`}
        >
          <Icon className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="q-mono text-eyebrow text-quint-300 uppercase">
              <span className="text-quint-400">{number}</span> <span aria-hidden="true">·</span> {name}
            </p>
            {showNew ? (
              <span className="q-mono inline-flex items-center rounded-pill bg-quint-500 px-2.5 py-1 text-[13px] leading-none font-semibold tracking-[0.08em] text-bg-0 uppercase shadow-[0_0_20px_rgba(43,127,255,0.55)]">
                {newBadge}
              </span>
            ) : null}
          </div>
          {activeIn ? (
            <p className="q-mono mt-2 text-[13px] leading-snug tracking-[0.02em] text-text-2">
              {activeInLabel} <span className="whitespace-nowrap text-text-1">{activeIn}</span>
            </p>
          ) : null}
        </div>
      </div>

      <h3 className="text-h3 mt-6 text-text-1 text-balance">{title}</h3>
      <p className="text-body mt-3 text-text-2">{body}</p>

      {showChip ? (
        <div className="mt-auto flex justify-end pt-6">
          <Badge>{chip}</Badge>
        </div>
      ) : (
        <div aria-hidden="true" className="mt-auto" />
      )}
    </article>
  );
}
