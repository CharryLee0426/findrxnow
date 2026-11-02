import type { ComponentType, SVGProps } from "react";
import {
  ClipboardList,
  ExternalLink,
  HeartPulse,
  Pill,
  Plus,
  ShieldCheck,
  Stethoscope,
  TriangleAlert,
} from "@/components/landing/icons";
import { Eyebrow, Section } from "@/components/landing/ui";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { EVIDENCE_LINKS } from "@/lib/site";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

/**
 * One icon per t.safety.items entry, in dictionary order: nitrates (warning), health history, when to get help,
 * common side effects, dapoxetine side effects, dapoxetine interactions.
 */
const SAFETY_ICONS: Icon[] = [TriangleAlert, Stethoscope, HeartPulse, ClipboardList, Pill, ShieldCheck];

/**
 * Spec §3 section 9: the safety summary (band 0) followed by the FAQ (band 1).
 * Server-rendered with no motion, so the safety copy is complete and readable on first paint and the FAQ
 * disclosures work without JavaScript.
 */
export function SafetyFaq({ t }: { t: Dictionary }) {
  return (
    <>
      <SafetyInfo t={t} />
      <Faq t={t} />
    </>
  );
}

function SafetyInfo({ t }: { t: Dictionary }) {
  const s = t.safety;
  const labels = [
    { label: s.labels.viagra, href: EVIDENCE_LINKS.viagraLabel },
    { label: s.labels.cialis, href: EVIDENCE_LINKS.cialisLabel },
  ];

  return (
    <Section
      id="safety"
      band={0}
      labelledBy="safety-title"
      containerClassName="grid gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.75fr)] xl:gap-16"
    >
      <div className="max-w-2xl xl:sticky xl:top-28 xl:self-start">
        <Eyebrow>{s.eyebrow}</Eyebrow>
        <h2 id="safety-title" className="mt-5 text-balance text-h2 text-text-1">
          {s.title}
        </h2>
        <p className="mt-6 text-body-lg text-text-2">{s.intro}</p>
        <ul role="list" className="mt-7 flex flex-col gap-1 md:flex-row md:flex-wrap md:gap-x-8 xl:flex-col">
          {labels.map(({ label, href }) => (
            <li key={href}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-11 items-center gap-2 rounded-sm text-[16px] leading-snug font-medium text-quint-300 underline decoration-quint-300/30 underline-offset-[5px] transition-colors duration-200 hover:text-text-1 hover:decoration-quint-300"
              >
                {label}
                <ExternalLink className="size-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <ul role="list" className="grid gap-4 md:grid-cols-2">
          {s.items.map((item, i) => {
            const Icon = SAFETY_ICONS[i] ?? ShieldCheck;
            const warning = i === 0;
            return (
              <li
                key={item.title}
                className={`glass-card relative flex flex-col p-6 sm:p-7 ${
                  warning
                    ? "border-heat-300/35 bg-[linear-gradient(160deg,rgb(255_179_107/0.10),rgb(255_179_107/0.03)_55%,rgb(255_255_255/0.02))] hover:shadow-[0_0_80px_rgb(255_179_107/0.14)]"
                    : ""
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`grid size-11 place-items-center rounded-md border ${
                    warning
                      ? "border-heat-300/40 bg-heat-300/10 text-heat-300"
                      : "border-hairline bg-white/[0.03] text-quint-300"
                  }`}
                >
                  <Icon className="size-[22px]" />
                </span>
                <h3 className={`mt-5 text-h3 text-balance ${warning ? "text-heat-300" : "text-text-1"}`}>
                  {item.title}
                </h3>
                <p className="mt-3 text-body text-text-2">{item.body}</p>
              </li>
            );
          })}
        </ul>
        <p className="mt-8 max-w-3xl text-body text-text-2">{s.more}</p>
      </div>
    </Section>
  );
}

/*
 * Native <details>/<summary> disclosures: keyboard and screen-reader accessible and fully functional without
 * JavaScript. Where the browser supports ::details-content and interpolate-size, the answer also eases open;
 * elsewhere (and under reduced motion) it simply toggles.
 */
function Faq({ t }: { t: Dictionary }) {
  const f = t.faq;

  return (
    <Section
      id="faq"
      band={1}
      labelledBy="faq-title"
      containerClassName="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16"
    >
      <div className="lg:sticky lg:top-28 lg:self-start">
        <Eyebrow>{f.eyebrow}</Eyebrow>
        <h2 id="faq-title" className="mt-5 text-balance text-h2 text-text-1">
          {f.title}
        </h2>
      </div>

      <div className="border-t border-hairline">
        {f.items.map((item) => (
          <details
            key={item.question}
            className={[
              "group border-b border-hairline [interpolate-size:allow-keywords]",
              "details-content:h-0 details-content:overflow-clip details-content:opacity-0",
              "details-content:transition-[height,opacity,content-visibility] details-content:duration-300",
              "details-content:ease-out details-content:[transition-behavior:allow-discrete]",
              "open:details-content:h-auto open:details-content:opacity-100",
              "motion-reduce:details-content:transition-none",
            ].join(" ")}
          >
            <summary className="group/q flex cursor-pointer list-none items-center justify-between gap-6 rounded-md py-6 sm:py-7 [&::-webkit-details-marker]:hidden">
              <h3 className="text-h3 text-text-1 transition-colors duration-200 group-hover/q:text-quint-300">
                {item.question}
              </h3>
              <span
                aria-hidden="true"
                className="grid size-10 shrink-0 place-items-center rounded-full border border-hairline text-quint-300 transition-[transform,border-color,background-color] duration-300 ease-out group-hover/q:border-quint-400/50 group-open:rotate-45 group-open:border-quint-400/50 group-open:bg-quint-500/15 sm:size-11"
              >
                <Plus className="size-5" />
              </span>
            </summary>
            <p className="-mt-1 max-w-[62ch] pb-7 text-body text-text-2 sm:-mt-2 sm:pr-16">{item.answer}</p>
          </details>
        ))}
      </div>
    </Section>
  );
}
