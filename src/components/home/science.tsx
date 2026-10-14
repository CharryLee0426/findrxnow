import { ChevronDown } from "@/components/ui/icons";
import { SectionHeading } from "@/components/ui/section-heading";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { EVIDENCE_LINKS } from "@/lib/site";
import { TissueDiagram } from "./tissue-diagram";

const TAG_STYLES = [
  "bg-sky-50 text-sky-700 ring-sky-200",
  "bg-indigo-50 text-indigo-700 ring-indigo-200",
  "bg-orange-50 text-orange-700 ring-orange-200",
];

const STAT_STYLES = ["from-teal-400 to-teal-600", "from-brand-500 to-brand-700", "from-heat-400 to-heat-600"];

const SOURCE_KEYS = ["mechanism", "viagraLabel"] as const;

export function Science({ t }: { t: Dictionary }) {
  const s = t.science;

  return (
    <section id="science" className="relative overflow-hidden bg-white py-24 sm:py-32">
      <div className="bg-halo pointer-events-none absolute inset-0" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading eyebrow={s.eyebrow} title={s.titleLine1} accent={s.titleLine2} subtitle={s.subtitle} />

        <div className="mt-16 grid items-center gap-10 lg:mt-20 lg:grid-cols-2 lg:gap-16">
          <TissueDiagram labels={s.diagram} />
          <div>
            <ol className="space-y-4">
              {s.steps.map((step, i) => (
                <li key={step.title} className="reveal flex gap-5 rounded-3xl bg-white p-6 shadow-card ring-1 ring-line">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-50 font-display text-sm font-extrabold text-brand-600">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <h3 className="font-display text-lg font-bold tracking-tight text-ink">{step.title}</h3>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${TAG_STYLES[i]}`}>{step.tag}</span>
                    </div>
                    <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>

            <details className="reveal group mt-4 rounded-3xl bg-canvas px-6 py-5 ring-1 ring-line">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[15px] font-bold tracking-tight text-ink [&::-webkit-details-marker]:hidden">
                {s.learnMore.title}
                <ChevronDown className="size-4 shrink-0 text-muted transition-transform duration-300 group-open:rotate-180" />
              </summary>
              <div className="mt-3 space-y-3 text-[14px] leading-relaxed text-ink-soft">
                {s.learnMore.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
                <p className="pt-1 text-[12px] text-muted">
                  {s.learnMore.sourcesLabel}:{" "}
                  {SOURCE_KEYS.map((key, i) => (
                    <span key={key}>
                      {i > 0 && " · "}
                      <a
                        href={EVIDENCE_LINKS[key]}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-brand-600 underline-offset-2 hover:underline"
                      >
                        {s.learnMore.sources[key]}
                      </a>
                    </span>
                  ))}
                </p>
              </div>
            </details>
          </div>
        </div>

        <h3 className="sr-only">{s.statsLabel}</h3>
        <dl className="mt-24 grid gap-y-12 sm:mt-32 md:grid-cols-3">
          {s.stats.map((stat, i) => (
            <div key={stat.label} className="reveal flex flex-col-reverse items-center text-center">
              <dt className="mt-3 text-[11px] font-bold uppercase tracking-[0.2em] text-muted">{stat.label}</dt>
              <dd
                className={`bg-gradient-to-b bg-clip-text font-display text-6xl font-extrabold tracking-[-0.06em] text-transparent md:text-5xl lg:text-6xl xl:text-7xl ${STAT_STYLES[i]}`}
              >
                {stat.value}
                {stat.unit && <span className="text-4xl lg:text-5xl">{stat.unit}</span>}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
