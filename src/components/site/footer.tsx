import Link from "next/link";
import { ShieldCheck } from "@/components/landing/icons";
import { QuintWordmark } from "@/components/landing/quint-wordmark";
import { Mail } from "@/components/ui/icons";
import { localizedPath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { LEGAL_LINKS, SUPPORT_EMAIL } from "@/lib/site";
import { LanguageSwitcher } from "./language-switcher";

/**
 * Landing-page footer (spec §3 section 9, §7): the two compliance paragraphs come first, above the links,
 * then the wordmark and link columns, the site disclaimer, and a bottom bar with the seven legal links,
 * the copyright and the language switcher.
 */
export function Footer({ t, locale }: { t: Dictionary; locale: Locale }) {
  const f = t.footer;
  const columns = [
    {
      id: "footer-product",
      title: f.product,
      links: [
        { label: t.nav.howItWorks, href: localizedPath(locale, "/#how-it-works") },
        { label: t.nav.quint, href: localizedPath(locale, "/#quint") },
        { label: t.nav.delivery, href: localizedPath(locale, "/#delivery") },
        { label: f.safety, href: localizedPath(locale, "/#safety") },
        { label: f.faq, href: localizedPath(locale, "/#faq") },
        { label: t.nav.start, href: localizedPath(locale, "/get-started") },
      ],
    },
    {
      id: "footer-account",
      title: f.account,
      links: [
        { label: t.common.signIn, href: localizedPath(locale, "/sign-in") },
        { label: f.createAccount, href: localizedPath(locale, "/sign-up") },
        { label: t.common.myAccount, href: localizedPath(locale, "/account") },
      ],
    },
  ];
  const legalKeys = ["terms", "privacy", "privacyPractices", "refunds", "medicalConsent", "california", "billOfRights"] as const;

  return (
    <footer className="q-noise relative isolate overflow-hidden border-t border-hairline bg-bg-0">
      {/* Faint brand light along the top edge, so the footer reads as its own band after the FAQ. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-64 bg-[radial-gradient(50%_100%_at_50%_0%,rgba(43,127,255,0.10),transparent_70%)]"
      />

      <div className="q-container pb-6 pt-16 md:pb-4 md:pt-20">
        {/* §7 compliance copy: body size, --text-2, above the footer links. */}
        <div className="grid gap-5 rounded-lg border border-hairline bg-white/[0.02] p-6 md:grid-cols-[auto_1fr] md:gap-6 md:p-8">
          <span
            aria-hidden="true"
            className="grid size-11 place-items-center rounded-full bg-quint-500/15 text-quint-300 ring-1 ring-inset ring-quint-400/25"
          >
            <ShieldCheck className="size-5" />
          </span>
          <div className="max-w-[76ch] space-y-4 text-body text-text-2">
            <p>{f.compliance[0]}</p>
            <p>{f.compliance[1]}</p>
          </div>
        </div>

        <div className="mt-14 grid gap-12 md:mt-16 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <QuintWordmark locale={locale} by={t.nav.wordmarkBy} label={t.nav.homeLabel} size="lg" />
            <p className="mt-5 max-w-xs text-body text-text-2">{f.tagline}</p>
            {SUPPORT_EMAIL && (
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="mt-4 inline-flex min-h-11 items-center gap-2.5 rounded-md text-[16px] text-text-2 transition-colors hover:text-text-1"
              >
                <Mail className="size-[18px] shrink-0" />
                {SUPPORT_EMAIL}
              </a>
            )}
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:col-span-6 lg:col-start-7 lg:gap-8">
            {columns.map((column) => (
              <div key={column.id}>
                <p id={column.id} className="q-eyebrow">
                  {column.title}
                </p>
                <ul aria-labelledby={column.id} className="mt-4">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="inline-flex min-h-11 items-center rounded-md py-1.5 text-[16px] leading-snug text-text-2 transition-colors duration-200 hover:text-text-1"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 border-t border-hairline pt-8">
          <p className="max-w-[110ch] text-fine text-text-2">{f.disclaimer}</p>
        </div>

        {/*
          Bottom bar: legal links separated by hairline dividers, then copyright + language.
          The list is pulled 13 px left inside a clipping box, so the divider that starts each wrapped line is
          hidden and every line begins flush with the copyright; the box's 8 px padding keeps focus rings visible.
        */}
        <div className="mt-8 border-t border-hairline pt-5">
          <nav aria-label={f.legal} className="-mx-2 -my-1 overflow-hidden px-2 py-1">
            <ul className="-ml-[13px] flex flex-wrap items-center">
              {legalKeys.map((key) => (
                <li
                  key={key}
                  className="relative pl-[13px] pr-3 before:absolute before:left-0 before:top-1/2 before:h-3.5 before:w-px before:-translate-y-1/2 before:bg-white/20"
                >
                  <Link
                    href={LEGAL_LINKS[key]}
                    className="inline-flex min-h-11 items-center rounded-sm text-fine text-text-2 transition-colors duration-200 hover:text-text-1"
                  >
                    {f.legalLinks[key]}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-4 flex flex-col-reverse items-start justify-between gap-5 sm:flex-row sm:items-center">
            <p className="text-fine text-text-2">{f.copyright}</p>
            <LanguageSwitcher tone="quint" />
          </div>
        </div>
      </div>

      {/* Oversized wordmark that bleeds off the bottom edge; decoration only. */}
      <div aria-hidden="true" className="pointer-events-none select-none">
        <p className="q-container -mb-[0.2em] bg-gradient-to-b from-white/[0.09] to-white/0 bg-clip-text text-center font-quint text-[clamp(96px,28vw,400px)] font-bold leading-[0.9] tracking-[-0.06em] text-transparent">
          QUINT
        </p>
      </div>
    </footer>
  );
}
