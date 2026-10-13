import type { ReactNode } from "react";

export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p className={`text-[11px] font-bold uppercase tracking-[0.22em] text-muted ${className}`}>{children}</p>
  );
}

/**
 * Reference-style heading: small grey eyebrow, heavy tight display type, and a blue accent phrase
 * either on its own line ("stacked") or continuing the sentence ("inline").
 */
export function SectionHeading({
  eyebrow,
  title,
  accent,
  subtitle,
  layout = "stacked",
  align = "center",
  as: Tag = "h2",
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  subtitle?: string;
  layout?: "stacked" | "inline";
  align?: "center" | "left";
  as?: "h1" | "h2";
}) {
  const centered = align === "center";
  return (
    <div className={`reveal ${centered ? "mx-auto max-w-3xl text-center" : "max-w-2xl"}`}>
      <Eyebrow>{eyebrow}</Eyebrow>
      <Tag className="mt-4 text-balance font-display text-[38px] font-extrabold leading-[1.02] tracking-[-0.05em] text-ink sm:text-5xl lg:text-[60px]">
        {layout === "stacked" ? (
          <>
            <span className="block">{title}</span>
            {accent && <span className="block text-brand-600">{accent}</span>}
          </>
        ) : (
          <>
            {title} {accent && <span className="text-brand-600">{accent}</span>}
          </>
        )}
      </Tag>
      {subtitle && (
        <p className={`mt-5 text-base leading-relaxed text-ink-soft sm:text-lg ${centered ? "mx-auto max-w-xl" : ""}`}>
          {subtitle}
        </p>
      )}
    </div>
  );
}
