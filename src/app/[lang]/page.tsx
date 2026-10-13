import { notFound } from "next/navigation";
import { Comparison } from "@/components/home/comparison";
import { FinalCta } from "@/components/home/final-cta";
import { Hero } from "@/components/home/hero";
import { Process } from "@/components/home/process";
import { Science } from "@/components/home/science";
import { Testimonials } from "@/components/home/testimonials";
import { Footer } from "@/components/site/footer";
import { Navbar } from "@/components/site/navbar";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <>
      <Navbar />
      <main id="main">
        <Hero />
        <Science t={t} />
        <Comparison t={t} />
        <Process t={t} locale={lang} />
        <Testimonials t={t} />
        <FinalCta t={t} locale={lang} />
      </main>
      <Footer t={t} locale={lang} />
    </>
  );
}
