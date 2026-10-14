import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { lang as langParam } from "next/root-params";
import { AssessmentExperience } from "@/components/assessment/assessment-experience";
import { MinimalHeader } from "@/components/site/minimal-header";
import { defaultLocale, isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { localeAlternates } from "@/lib/i18n/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await langParam();
  const locale = isLocale(lang) ? lang : defaultLocale;
  return { title: getDictionary(locale).meta.getStarted, alternates: localeAlternates(locale, "/get-started") };
}

export default async function GetStartedPage({ params }: PageProps<"/[lang]/get-started">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <div className="min-h-[100svh] bg-white">
      <MinimalHeader t={t} locale={lang} />
      <main id="main" className="relative">
        <div className="bg-halo pointer-events-none absolute inset-x-0 top-0 h-80" />
        <div className="relative mx-auto max-w-xl px-5 pb-24 pt-10 sm:pt-14">
          <AssessmentExperience />
        </div>
      </main>
    </div>
  );
}
