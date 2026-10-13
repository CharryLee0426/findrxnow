import Link from "next/link";
import { Mail, Phone } from "@/components/ui/icons";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { LanguageSwitcher } from "./language-switcher";
import { Logo } from "./logo";

export function Footer({ t, locale }: { t: Dictionary; locale: Locale }) {
  const f = t.footer;
  const columns = [
    {
      title: f.product,
      links: [
        { label: t.nav.science, href: `/${locale}#science` },
        { label: t.nav.process, href: `/${locale}#process` },
        { label: t.nav.testimonials, href: `/${locale}#testimonials` },
        { label: t.common.getStarted, href: `/${locale}/get-started` },
      ],
    },
    {
      title: f.account,
      links: [
        { label: t.common.signIn, href: `/${locale}/sign-in` },
        { label: f.createAccount, href: `/${locale}/sign-up` },
        { label: t.common.myAccount, href: `/${locale}/account` },
      ],
    },
    {
      title: f.legal,
      links: [
        { label: f.terms, href: "#" },
        { label: f.privacy, href: "#" },
        { label: f.telehealth, href: "#" },
        { label: f.hipaa, href: "#" },
      ],
    },
  ];

  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div>
            <Logo locale={locale} />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-soft">{f.tagline}</p>
            <div className="mt-6 space-y-2 text-sm text-ink-soft">
              <a href={`mailto:${f.email}`} className="flex items-center gap-2 hover:text-ink">
                <Mail className="size-4" />
                {f.email}
              </a>
              <a href={`tel:${f.phone.replace(/[^\d+]/g, "")}`} className="flex items-center gap-2 hover:text-ink">
                <Phone className="size-4" />
                {f.phone}
              </a>
              <p className="text-muted">{f.address}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            {columns.map((column) => (
              <div key={column.title}>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted">{column.title}</p>
                <ul className="mt-4 space-y-3">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link href={link.href} className="text-sm text-ink-soft transition-colors hover:text-ink">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-14 max-w-4xl text-xs leading-relaxed text-muted">{f.disclaimer}</p>

        <div className="mt-8 flex flex-col-reverse items-start justify-between gap-4 border-t border-line pt-8 sm:flex-row sm:items-center">
          <p className="text-xs text-muted">{f.copyright}</p>
          <LanguageSwitcher />
        </div>
      </div>
    </footer>
  );
}
