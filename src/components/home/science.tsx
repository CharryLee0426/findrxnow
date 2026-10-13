import { ArrowUpRight, CheckCircle } from "@/components/ui/icons";
import { SectionHeading } from "@/components/ui/section-heading";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { PlateArt, StopwatchArt, WindowArt } from "./feature-art";
import { VesselDiagram } from "./vessel-diagram";

const TAG_STYLES = [
  "bg-sky-50 text-sky-700 ring-sky-200",
  "bg-indigo-50 text-indigo-700 ring-indigo-200",
  "bg-rose-50 text-rose-700 ring-rose-200",
  "bg-orange-50 text-orange-700 ring-orange-200",
];

const STAT_STYLES = [
  "from-teal-400 to-teal-600",
  "from-brand-500 to-brand-700",
  "from-brand-800 to-navy-900",
  "from-heat-400 to-heat-600",
];

export function Science({ t }: { t: Dictionary }) {
  const s = t.science;
  const arts = [<StopwatchArt key="a" />, <PlateArt key="b" />, <WindowArt key="c" days={s.weekendDays} />];

  return (
    <section id="science" className="relative overflow-hidden bg-white py-24 sm:py-32">
      <div className="bg-halo pointer-events-none absolute inset-0" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading eyebrow={s.eyebrow} title={s.titleLine1} accent={s.titleLine2} subtitle={s.subtitle} />

        <div className="mt-16 grid items-center gap-10 lg:mt-20 lg:grid-cols-2 lg:gap-16">
          <VesselDiagram labels={s.diagram} />
          <ol className="space-y-4">
            {s.steps.map((step, i) => (
              <li key={step.title} className="reveal flex gap-5 rounded-3xl bg-white p-6 shadow-card ring-1 ring-line">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-50 font-display text-sm font-extrabold text-brand-600">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="font-display text-lg font-bold tracking-tight text-ink">{step.title}</h3>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${TAG_STYLES[i]}`}>
                      {step.tag}
                    </span>
                  </div>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <dl className="mt-24 grid grid-cols-2 gap-y-12 sm:mt-32 lg:grid-cols-4">
          {s.stats.map((stat, i) => (
            <div key={stat.label} className="reveal flex flex-col-reverse items-center text-center">
              <dt className="mt-3 text-[11px] font-bold uppercase tracking-[0.2em] text-muted">{stat.label}</dt>
              <dd
                className={`bg-gradient-to-b bg-clip-text font-display text-6xl font-extrabold tracking-[-0.06em] text-transparent sm:text-7xl ${STAT_STYLES[i]}`}
              >
                {stat.value}
                <span className="text-4xl sm:text-5xl">{stat.unit}</span>
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-28 sm:mt-36">
          <SectionHeading
            eyebrow={s.featuresEyebrow}
            title={s.featuresTitle}
            accent={s.featuresTitleAccent}
            subtitle={s.featuresSubtitle}
            layout="inline"
          />
          <div className="mx-auto mt-14 max-w-4xl space-y-8">
            {s.features.map((feature, i) => (
              <article
                key={feature.title}
                className="reveal relative grid items-center gap-6 overflow-hidden rounded-[2rem] bg-white p-8 shadow-card ring-1 ring-line sm:p-10 md:grid-cols-[1.35fr_1fr]"
              >
                <div className={i % 2 ? "md:order-2" : ""}>
                  <h3 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-[28px]">
                    {feature.title}
                  </h3>
                  <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">{feature.body}</p>
                  <ul className="mt-6 space-y-3">
                    {feature.points.map((point) => (
                      <li key={point} className="flex items-center gap-3 text-[14px] text-ink-soft">
                        <CheckCircle className="size-[18px] shrink-0 text-brand-600" />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className={`relative flex justify-center ${i % 2 ? "md:order-1" : ""}`}>
                  <div className="absolute inset-x-8 bottom-4 h-24 rounded-full bg-brand-400/20 blur-3xl" />
                  <div className="relative">{arts[i]}</div>
                </div>
                <ArrowUpRight className="absolute right-6 top-6 size-4 text-muted" />
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
