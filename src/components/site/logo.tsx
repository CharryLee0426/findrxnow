import Link from "next/link";
import { localizedPath, type Locale } from "@/lib/i18n/config";
import { SITE_NAME } from "@/lib/site";

export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="findrxnow-mark" x1="0" y1="32" x2="32" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2563eb" />
          <stop offset="0.6" stopColor="#5b8bff" />
          <stop offset="1" stopColor="#ff8a4c" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#findrxnow-mark)" />
      <path
        d="M6.5 16.5h4l2.2-5 3.6 11 3.1-8.5 1.6 2.5h4.5"
        fill="none"
        stroke="#fff"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ locale, tone = "dark" }: { locale: Locale; tone?: "dark" | "light" }) {
  return (
    <Link
      href={localizedPath(locale)}
      className={`inline-flex items-center gap-2.5 font-display text-[20px] font-extrabold uppercase tracking-[-0.05em] ${
        tone === "light" ? "text-white" : "text-ink"
      }`}
      aria-label={SITE_NAME}
    >
      <LogoMark />
      <span>
        Find<span className={tone === "light" ? "text-brand-300" : "text-brand-600"}>Rx</span>Now
      </span>
    </Link>
  );
}
