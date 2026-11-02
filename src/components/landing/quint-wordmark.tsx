import Link from "next/link";
import { localizedPath, type Locale } from "@/lib/i18n/config";

/**
 * QUINT wordmark (spec §6 "Nav wordmark"): "QUINT" set in Geist 700 with tight tracking, and a 12 px mono
 * "by FindRxNow" line beneath. Links to the localized home page; the visible words are the link's accessible
 * name ("QUINT by FindRxNow"), so it matches what sighted voice-control users read (WCAG 2.5.3).
 * Works in server and client components. `size="lg"` is the footer variant.
 */
export function QuintWordmark({
  locale,
  by,
  size = "md",
  className = "",
  onClick,
}: {
  locale: Locale;
  by: string;
  size?: "md" | "lg";
  className?: string;
  /** Client callers only (e.g. the nav closes its mobile panel). */
  onClick?: () => void;
}) {
  return (
    <Link
      href={localizedPath(locale)}
      onClick={onClick}
      className={`inline-flex min-h-11 shrink-0 flex-col justify-center rounded-md text-text-1 ${className}`}
    >
      <span
        className={`relative block w-fit font-quint font-bold leading-none tracking-[-0.055em] ${
          size === "lg" ? "text-[34px]" : "text-[24px]"
        }`}
      >
        QUINT
        <span aria-hidden="true" className="absolute -right-2 top-[0.06em] size-1.5 rounded-full bg-quint-400 shadow-[0_0_10px_rgba(90,166,255,0.9)]" />
      </span>
      <span className="sr-only"> </span>
      <span
        className="q-mono mt-1 block whitespace-nowrap text-[12px] font-medium leading-none tracking-[0.02em] text-text-2"
      >
        {by}
      </span>
    </Link>
  );
}
