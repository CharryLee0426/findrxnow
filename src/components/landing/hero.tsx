import type { CSSProperties } from "react";
import { localizedPath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { DissolvingTablet } from "./dissolving-tablet";
import { ArrowDown, ArrowRight, Check, ChevronDown, ShieldCheck } from "./icons";
import { ButtonLink, Eyebrow } from "./ui";

/*
 * Spec §3 "Section 2 — Hero": two columns 7/5 from lg (text left, DissolvingTablet right), stacked on mobile with the
 * tablet 420 px tall under the text. 92vh on desktop, natural height on mobile, clear of the fixed 72 px nav.
 * Backdrop: radial glow + 64 px grid fading out + 3 % noise. The text enters with a CSS fade-up (no JS reveal on the
 * H1, which is the LCP element); globals.css collapses it to no motion under prefers-reduced-motion.
 */

const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

/* Soft edge mask for the tablet canvas: fades the outer ~12 % at the sides, 8 % at the top and 10 % at the bottom. */
const FEATHER_MASK =
  "linear-gradient(to right, transparent, #000 12%, #000 88%, transparent), linear-gradient(to bottom, transparent, #000 8%, #000 90%, transparent)";
const FEATHER: CSSProperties = {
  maskImage: FEATHER_MASK,
  maskComposite: "intersect",
  WebkitMaskImage: FEATHER_MASK,
  WebkitMaskComposite: "source-in",
};

export function Hero({ t, locale }: { t: Dictionary; locale: Locale }) {
  const h = t.hero;

  return (
    <section
      id="top"
      aria-labelledby="hero-title"
      className="q-noise relative isolate overflow-hidden bg-bg-0 lg:flex lg:min-h-[92vh] lg:flex-col lg:justify-center lg:border-b lg:border-hairline"
    >
      <div aria-hidden="true" className="q-hero-glow pointer-events-none absolute inset-0 -z-10" />
      <div aria-hidden="true" className="q-grid pointer-events-none absolute inset-0 -z-10" />
      {/* A second, off-centre bloom that sits behind the tablet column on desktop. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 hidden bg-[radial-gradient(38%_48%_at_78%_58%,rgba(43,127,255,0.2),transparent_70%)] lg:block"
      />
      {/* Fades the backdrop into the next band so the tiles sit on a clean edge. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 bg-[linear-gradient(180deg,transparent,var(--bg-0))]"
      />

      <div className="q-container grid gap-y-6 pb-6 pt-[104px] lg:grid-cols-12 lg:items-center lg:gap-x-8 lg:pb-[104px] lg:pt-[112px]">
        {/* z-10 keeps the text column (and its safety link) above the tablet where the two overlap at md. */}
        <div className="relative z-10 lg:col-span-7">
          <hgroup>
            <Eyebrow className="items-start text-balance leading-[1.5] before:mt-[0.5em]">{h.eyebrow}</Eyebrow>
            <h1 id="hero-title" className="mt-5 text-balance text-display text-text-1 lg:mt-6">
              {h.title}
            </h1>
            <p className="mt-3 animate-fade-up text-balance text-h2 text-text-1 lg:mt-4" style={delay(80)}>
              {h.subheadline} <span className="text-quint-300">{h.subheadlineAccent}</span>
            </p>
          </hgroup>

          <p className="mt-6 max-w-[37rem] animate-fade-up text-body-lg text-text-2" style={delay(160)}>
            {h.lead}
          </p>

          <div
            className="mt-8 flex animate-fade-up flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center"
            style={delay(240)}
          >
            <ButtonLink
              href={localizedPath(locale, "/get-started")}
              className="w-full whitespace-normal text-balance px-6 py-3 text-center sm:w-auto sm:px-7"
            >
              {h.primaryCta}
              <ArrowRight className="hidden size-[18px] shrink-0 sm:block" />
            </ButtonLink>
            <ButtonLink variant="secondary" href="#quint" className="w-full whitespace-normal py-3 text-center sm:w-auto">
              {h.secondaryCta}
              <ArrowDown className="size-[18px] shrink-0 text-quint-300" />
            </ButtonLink>
          </div>

          <div className="mt-9 animate-fade-up border-t border-hairline pt-6 lg:mt-10" style={delay(320)}>
            {/*
             * Trust row. Mobile: a stacked checklist. sm+: one mono row separated by dots; the wrapper clips the
             * separator that would otherwise lead a wrapped line, so the dots only ever sit between items.
             */}
            <div className="sm:overflow-hidden">
              <ul
                aria-label={h.trustLabel}
                role="list"
                className="q-mono flex flex-col gap-2.5 text-eyebrow uppercase text-text-2 sm:-ml-7 sm:flex-row sm:flex-wrap sm:gap-x-0 sm:gap-y-3"
              >
                {h.trust.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2.5 before:hidden sm:relative sm:gap-0 sm:pl-7 sm:before:absolute sm:before:left-[11px] sm:before:top-1/2 sm:before:block sm:before:size-1 sm:before:-translate-y-1/2 sm:before:rounded-full sm:before:bg-quint-400 sm:before:content-['']"
                  >
                    <Check className="size-4 shrink-0 text-quint-400 sm:hidden" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/*
             * Existing safety disclosure: stays visible in the hero. Each clause is unbreakable and carries its own
             * leading dot, so a wrap always falls between clauses and the dot travels with the clause it introduces.
             */}
            <p className="mt-5 text-body text-text-2">
              <span className="whitespace-nowrap">
                <ShieldCheck className="-mt-0.5 mr-1.5 inline-block size-[18px] align-middle text-quint-300" />
                {h.rxOnly}
              </span>
              <span className="sr-only">. </span>{" "}
              <span className="whitespace-nowrap">
                <span aria-hidden="true">·&nbsp;</span>
                {h.nitrates}
              </span>
              <span className="sr-only">. </span>{" "}
              <span className="whitespace-nowrap">
                <span aria-hidden="true">·&nbsp;</span>
                {/* Vertical padding widens the touch target to 44 px without changing the line height. */}
                <a
                  href="#safety"
                  className="rounded-sm py-3 font-medium text-text-1 underline decoration-[rgba(143,208,255,0.45)] underline-offset-4 transition-colors hover:text-quint-300 hover:decoration-quint-300"
                >
                  {h.safetyLink}
                  <ChevronDown className="ml-1 inline-block size-4 align-[-0.15em]" />
                </a>
              </span>
            </p>
          </div>
        </div>

        <div
          className="pointer-events-none relative -mx-[var(--gutter)] flex animate-fade-up justify-center sm:mx-0 md:-mt-16 lg:col-span-5 lg:mt-0"
          style={delay(200)}
        >
          {/* Shrink-wraps the canvas and feathers its edges so its glow never ends on a hard rectangle. */}
          <div className="w-full md:w-auto lg:w-full" style={FEATHER}>
            <DissolvingTablet label={h.tabletAlt} />
          </div>
        </div>
      </div>
    </section>
  );
}
