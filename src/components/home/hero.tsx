"use client";

import { useState } from "react";
import { useI18n } from "@/components/providers/i18n-provider";
import { Check, Lock, Shield, Star } from "@/components/ui/icons";
import { PillLink } from "@/components/ui/pill-button";
import { HeroCanvas, type HeroPhase, type HeroStatus } from "./hero-canvas";

const STATUS_DOT: Record<HeroStatus, string> = {
  restricted: "bg-brand-400",
  activating: "bg-sky-300 animate-blink",
  optimal: "bg-heat-400",
};

function HeroVisual() {
  const { t } = useI18n();
  const hud = t.hero.hud;
  const [phase, setPhase] = useState<HeroPhase>({ flow: 31, status: "restricted", minutes: 0 });
  const status = {
    restricted: hud.statusRestricted,
    activating: hud.statusActivating,
    optimal: hud.statusOptimal,
  }[phase.status];
  const minutes = Math.floor(phase.minutes);
  const seconds = Math.floor((phase.minutes - minutes) * 60);
  const timecode = `T+${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  return (
    <>
      <HeroCanvas onPhase={setPhase} />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-navy-950/95 via-navy-950/50 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-navy-950 via-navy-950/50 to-transparent" />
      <div className="pointer-events-none absolute inset-0 bg-scanlines opacity-70" />
      <div className="pointer-events-none absolute inset-0 bg-grain opacity-[0.06] mix-blend-overlay" />

      {/* HUD frame */}
      <div className="pointer-events-none absolute inset-x-4 bottom-5 top-[84px] sm:inset-x-6" aria-hidden="true">
        <span className="absolute left-0 top-0 size-5 border-l border-t border-white/25" />
        <span className="absolute right-0 top-0 size-5 border-r border-t border-white/25" />
        <span className="absolute bottom-0 left-0 size-5 border-b border-l border-white/25" />
        <span className="absolute bottom-0 right-0 size-5 border-b border-r border-white/25" />
        <div className="absolute left-7 top-1.5 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-white/55">
          <span className="size-1.5 rounded-full bg-heat-500 animate-blink" />
          {hud.live} · {hud.scanLabel}
        </div>
        <div className="absolute right-7 top-1.5 font-mono text-[10px] tabular-nums tracking-[0.2em] text-white/55">
          {timecode}
        </div>
      </div>

      {/* Mobile HUD chip */}
      <div
        className="pointer-events-none absolute left-5 top-[118px] flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/75 backdrop-blur-md lg:hidden"
        aria-hidden="true"
      >
        <span className={`size-1.5 rounded-full ${STATUS_DOT[phase.status]}`} />
        {hud.flowLabel} {phase.flow}% · {status}
      </div>

      {/* Desktop HUD panel */}
      <div
        className="pointer-events-none absolute right-[5%] top-[30%] hidden w-[264px] rounded-2xl border border-white/10 bg-white/[0.04] p-5 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)] backdrop-blur-md lg:block"
        aria-hidden="true"
      >
        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-white/50">
          <span>{hud.flowLabel}</span>
          <span className="tabular-nums">{timecode}</span>
        </div>
        <div className="mt-2 flex items-baseline font-display text-[56px] font-extrabold leading-none tracking-[-0.05em] tabular-nums">
          {phase.flow}
          <span className="ml-1 text-2xl text-white/50">%</span>
        </div>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-400 via-[#d84a84] to-heat-400 transition-[width] duration-200 ease-out"
            style={{ width: `${phase.flow}%` }}
          />
        </div>
        <div className="mt-4 flex items-center gap-2 text-[13px] font-medium text-white/85">
          <span className={`size-2 rounded-full ${STATUS_DOT[phase.status]}`} />
          {status}
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
          <div>
            <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/45">{hud.onsetLabel}</dt>
            <dd className="mt-1 font-display text-lg font-bold">{hud.onsetValue}</dd>
          </div>
          <div>
            <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/45">{hud.windowLabel}</dt>
            <dd className="mt-1 font-display text-lg font-bold">{hud.windowValue}</dd>
          </div>
        </dl>
        <ul className="mt-4 space-y-2 text-[11px] font-medium">
          <li
            className={`flex items-center gap-2 transition-colors duration-500 ${
              phase.status === "restricted" ? "text-white/30" : "text-white/85"
            }`}
          >
            <Check className="size-3.5 text-sky-300" strokeWidth={2.4} />
            {hud.pathway}
          </li>
          <li
            className={`flex items-center gap-2 transition-colors duration-500 ${
              phase.status === "optimal" ? "text-white/85" : "text-white/30"
            }`}
          >
            <Check className="size-3.5 text-heat-300" strokeWidth={2.4} />
            {hud.pde5}
          </li>
        </ul>
      </div>
    </>
  );
}

export function Hero() {
  const { locale, t } = useI18n();

  return (
    <section className="relative isolate overflow-hidden bg-navy-950 text-white" aria-labelledby="hero-title">
      <HeroVisual />

      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-7xl flex-col justify-end px-5 pb-20 pt-40 sm:px-8 lg:pb-24">
        <div className="max-w-2xl animate-fade-up">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-semibold">
            <span>{t.hero.rating}</span>
            <span className="flex gap-0.5 text-heat-300" aria-hidden="true">
              {Array.from({ length: 5 }, (_, i) => (
                <Star key={i} className="size-3.5" />
              ))}
            </span>
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-[12px] text-white/60">
            <Shield className="size-3.5" />
            {t.hero.trust}
          </p>

          <p className="mt-9 text-[11px] font-bold uppercase tracking-[0.22em] text-white/55">{t.hero.eyebrow}</p>
          <h1
            id="hero-title"
            className="mt-4 text-balance font-display text-[44px] font-extrabold leading-[0.98] tracking-[-0.055em] sm:text-6xl lg:text-[78px]"
          >
            <span className="block">{t.hero.titleLine1}</span>
            <span className="text-gradient-heat block pb-1">{t.hero.titleLine2}</span>
          </h1>
          <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-white/70 sm:text-base">{t.hero.subtitle}</p>

          <div className="mt-9 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
            <PillLink href={`/${locale}/get-started`} variant="light" size="lg">
              {t.hero.cta}
            </PillLink>
            <p className="flex items-center gap-2 text-[12px] text-white/55">
              <Lock className="size-3.5" />
              {t.hero.ctaNote}
            </p>
          </div>
        </div>
      </div>

      <div
        className="pointer-events-none absolute bottom-8 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-white/40 md:flex"
        aria-hidden="true"
      >
        <span className="flex h-8 w-5 justify-center rounded-full border border-white/30 pt-1.5">
          <span className="size-1 rounded-full bg-white/70 animate-scroll-dot" />
        </span>
        {t.hero.scrollHint}
      </div>
    </section>
  );
}
