import { lang as langParam } from "next/root-params";
import { Logo } from "@/components/site/logo";
import { PillLink } from "@/components/ui/pill-button";
import { defaultLocale, isLocale, localizedPath } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

export default async function NotFound() {
  const lang = await langParam();
  const locale = isLocale(lang) ? lang : defaultLocale;
  const t = getDictionary(locale);

  return (
    <main className="bg-halo flex min-h-[100svh] flex-col items-center justify-center px-6 text-center">
      <Logo locale={locale} />
      <p className="mt-12 font-display text-[120px] font-extrabold leading-none tracking-[-0.08em] text-brand-600">404</p>
      <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink">{t.notFound.title}</h1>
      <p className="mt-3 max-w-sm text-ink-soft">{t.notFound.body}</p>
      <PillLink href={localizedPath(locale)} className="mt-8">
        {t.notFound.cta}
      </PillLink>
    </main>
  );
}
