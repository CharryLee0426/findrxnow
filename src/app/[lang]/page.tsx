import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { lang as langParam } from "next/root-params";
import { Benefits } from "@/components/home/benefits";
import { Comparison } from "@/components/home/comparison";
import { Hero } from "@/components/home/hero";
import { Process } from "@/components/home/process";
import { SafetyInfo } from "@/components/home/safety-info";
import { Science } from "@/components/home/science";
import { landingFontVariables } from "@/components/landing/fonts";
import { Footer } from "@/components/site/footer";
import { Navbar } from "@/components/site/navbar";
import { defaultLocale, isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { localeAlternates } from "@/lib/i18n/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await langParam();
  return { alternates: localeAlternates(isLocale(lang) ? lang : defaultLocale, "/") };
}

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <div className={`theme-quint ${landingFontVariables}`}>
      <noscript>
        <style>{"[data-reveal]{opacity:1!important;transform:none!important}"}</style>
      </noscript>
      <Navbar />
      <main id="main">
        <Hero t={t} locale={lang} />
        <Science t={t} />
        <Benefits t={t} />
        <Comparison t={t} />
        <Process t={t} locale={lang} />
        <SafetyInfo t={t} />
      </main>
      <Footer t={t} locale={lang} />
    </div>
  );
}
