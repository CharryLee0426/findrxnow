import Image from "next/image";
import heroImage from "@/assets/hero-couple.jpg";
import { ChevronDown, Lock, Shield } from "@/components/ui/icons";
import { PillLink } from "@/components/ui/pill-button";
import { localizedPath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export function Hero({ t, locale }: { t: Dictionary; locale: Locale }) {
  const h = t.hero;

  return (
    <section className="relative isolate overflow-hidden bg-navy-950 text-white" aria-labelledby="hero-title">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_55%_at_18%_45%,rgba(37,64,170,0.5),transparent_70%)]" />
      <div className="pointer-events-none absolute inset-0 bg-grain opacity-[0.05] mix-blend-overlay" />

      <div className="relative z-10 mx-auto flex max-w-7xl flex-col justify-center px-5 pb-12 pt-32 sm:px-8 lg:min-h-[clamp(40rem,100svh,60rem)] lg:pb-24 lg:pt-32">
        <div className="max-w-xl animate-fade-up lg:max-w-[34rem] xl:max-w-xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-brand-300">{h.eyebrow}</p>
          <h1 id="hero-title" className="mt-5 text-balance font-display font-extrabold">
            <span className="block text-[52px] leading-[0.95] tracking-[-0.055em] sm:text-7xl lg:text-[80px]">{h.titleLine1}</span>
            <span className="mt-4 block text-[30px] leading-[1.08] tracking-[-0.045em] sm:text-[42px] lg:text-[48px]">
              {h.titleLine2}
            </span>
            <span className="text-gradient-heat block pb-1 text-[30px] leading-[1.08] tracking-[-0.045em] sm:text-[42px] lg:text-[48px]">
              {h.titleLine3}
            </span>
          </h1>
          <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-white/75 sm:text-base">{h.subtitle}</p>

          <div className="mt-9 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
            <PillLink href={localizedPath(locale, "/get-started")} size="lg">
              {h.cta}
            </PillLink>
            <p className="flex items-center gap-2 text-[12px] text-white/60">
              <Lock className="size-3.5" />
              {h.ctaNote}
            </p>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-5 text-[12px] text-white/70">
            <span className="flex items-center gap-1.5">
              <Shield className="size-4 text-brand-300" />
              {h.rxOnly}
            </span>
            <span>{h.nitrates}</span>
            <a
              href="#safety"
              className="inline-flex items-center gap-1 font-semibold text-white underline decoration-white/30 underline-offset-4 transition-colors hover:decoration-white"
            >
              {h.safetyLink}
              <ChevronDown className="size-3.5" />
            </a>
          </div>
        </div>

        <div
          className="pointer-events-none absolute bottom-8 left-8 hidden flex-col items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-white/40 lg:flex"
          aria-hidden="true"
        >
          <span className="flex h-8 w-5 justify-center rounded-full border border-white/30 pt-1.5">
            <span className="size-1 rounded-full bg-white/70 animate-scroll-dot" />
          </span>
          {h.scrollHint}
        </div>
      </div>

      <figure className="relative aspect-[4/3] w-full sm:aspect-[16/9] lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[58%]">
        <Image
          src={heroImage}
          alt={h.imageAlt}
          fill
          placeholder="blur"
          loading="eager"
          fetchPriority="high"
          sizes="(min-width: 1024px) 58vw, 100vw"
          className="object-cover object-[82%_50%]"
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-navy-950 to-transparent lg:inset-y-0 lg:right-auto lg:h-auto lg:w-1/4 lg:bg-gradient-to-r" />
        <div className="pointer-events-none absolute inset-x-0 top-0 hidden h-40 bg-gradient-to-b from-navy-950/85 to-transparent lg:block" />
        <figcaption className="absolute bottom-3 right-3 rounded-full bg-navy-950/55 px-3 py-1 text-[10px] font-medium tracking-wide text-white/80 backdrop-blur-md sm:bottom-5 sm:right-5">
          {h.imageCaption}
        </figcaption>
      </figure>
    </section>
  );
}
