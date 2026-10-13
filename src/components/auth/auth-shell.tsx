import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { LanguageSwitcher } from "@/components/site/language-switcher";
import { Logo } from "@/components/site/logo";
import { AppleMark, CheckCircle, FacebookMark, GoogleMark, Mail, Star, XBrandMark, XMark } from "@/components/ui/icons";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { PendingAssessmentBanner } from "./pending-banner";

export function AuthShell({
  mode,
  t,
  locale,
  children,
}: {
  mode: "sign-in" | "sign-up";
  t: Dictionary;
  locale: Locale;
  children: ReactNode;
}) {
  const a = t.auth;

  return (
    <div className="grid min-h-[100svh] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="relative hidden overflow-hidden bg-navy-950 p-12 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -right-40 top-1/4 size-[560px] rounded-full bg-[radial-gradient(circle,rgba(255,106,61,0.38),transparent_65%)]" />
        <div className="pointer-events-none absolute -bottom-48 -left-24 size-[600px] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.55),transparent_65%)]" />
        <div className="pointer-events-none absolute inset-0 bg-scanlines opacity-60" />

        <div className="relative">
          <Logo locale={locale} tone="light" />
        </div>
        <div className="relative my-auto max-w-md py-16">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-white/55">{a.sideEyebrow}</p>
          <p className="mt-4 text-balance font-display text-5xl font-extrabold leading-[1.02] tracking-[-0.05em]">
            {a.sideTitle}
          </p>
          <p className="mt-5 text-[15px] leading-relaxed text-white/70">{a.sideSubtitle}</p>
          <ul className="mt-10 space-y-4">
            {a.sidePoints.map((point) => (
              <li key={point} className="flex items-center gap-3 text-[15px] text-white/85">
                <CheckCircle className="size-5 text-heat-300" />
                {point}
              </li>
            ))}
          </ul>
        </div>
        <figure className="relative max-w-md rounded-3xl bg-white/[0.06] p-6 ring-1 ring-white/10 backdrop-blur">
          <span className="flex gap-0.5 text-amber-400" aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <Star key={i} className="size-4" />
            ))}
          </span>
          <blockquote className="mt-3 text-[15px] leading-relaxed text-white/85">{a.quote}</blockquote>
          <figcaption className="mt-3 text-[13px] text-white/50">{a.quoteAuthor}</figcaption>
        </figure>
      </aside>

      <main id="main" className="flex flex-col bg-white">
        <div className="flex h-16 items-center justify-between gap-3 px-5 sm:px-8">
          <span className="lg:invisible">
            <Logo locale={locale} />
          </span>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link
              href={`/${locale}`}
              aria-label={t.common.exit}
              title={t.common.exit}
              className="grid size-9 place-items-center rounded-full text-muted ring-1 ring-line transition-colors hover:text-ink"
            >
              <XMark className="size-4" />
            </Link>
          </div>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 pb-16 pt-6 sm:px-0">
          <PendingAssessmentBanner mode={mode} />
          <div className="mb-5 flex items-center gap-2 text-[12px] text-muted">
            <span className="flex items-center gap-1" aria-hidden="true">
              <Mail className="size-4" />
              <GoogleMark className="size-4" />
              <AppleMark className="size-4 text-ink" />
              <FacebookMark className="size-4" />
              <XBrandMark className="size-3.5 text-ink" />
            </span>
            {a.methods}
          </div>
          <Suspense fallback={<div className="h-[420px] animate-pulse rounded-3xl bg-canvas" />}>{children}</Suspense>
        </div>
      </main>
    </div>
  );
}
