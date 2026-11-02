import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { lang as langParam } from "next/root-params";
import { DeliverySection } from "@/components/landing/delivery-section";
import { landingFontVariables } from "@/components/landing/fonts";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { QuintSection } from "@/components/landing/quint-section";
import { SafetyFaq } from "@/components/landing/safety-faq";
import { StatTiles } from "@/components/landing/stat-tiles";
import { VoiceAgentEntrance } from "@/components/landing/voice-agent-entrance";
import { Footer } from "@/components/site/footer";
import { Navbar } from "@/components/site/navbar";
import { defaultLocale, isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { localeAlternates } from "@/lib/i18n/metadata";
import { voiceAgentUrl } from "@/lib/voice-agent";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await langParam();
  const locale = isLocale(lang) ? lang : defaultLocale;
  const t = getDictionary(locale);
  return {
    alternates: localeAlternates(locale, "/"),
    openGraph: {
      type: "website",
      siteName: "FindRxNow",
      title: t.meta.title,
      description: t.meta.description,
      locale: locale === "es" ? "es_US" : "en_US",
      alternateLocale: locale === "es" ? ["en_US"] : ["es_US"],
    },
    twitter: { card: "summary_large_image", title: t.meta.title, description: t.meta.description },
  };
}

/**
 * QUINT landing page (spec §3): nav, hero, assessment stat tiles, how it works, QUINT 5-in-1,
 * 7-day delivery, safety + FAQ, footer with the §7 compliance copy.
 */
export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);
  const voiceHref = voiceAgentUrl();

  return (
    <div className={`theme-quint ${landingFontVariables}`}>
      <noscript>
        {/* Without JS: reveals stay visible, and the mobile menu toggle (which needs JS) is not shown as a dead control. */}
        <style>{"[data-reveal]{opacity:1!important;transform:none!important}.quint-menu-toggle{display:none!important}"}</style>
      </noscript>
      <Navbar />
      <main id="main">
        <Hero t={t} locale={lang} />
        <StatTiles t={t} />
        <HowItWorks t={t} />
        <QuintSection t={t} locale={lang} />
        <DeliverySection t={t} />
        <SafetyFaq t={t} />
        {voiceHref && <VoiceAgentEntrance href={voiceHref} t={t} />}
      </main>
      <Footer t={t} locale={lang} />
    </div>
  );
}
