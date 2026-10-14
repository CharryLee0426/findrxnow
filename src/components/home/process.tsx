import Link from "next/link";
import { ArrowUpRight, ClipboardCheck, Package, Stethoscope } from "@/components/ui/icons";
import { PillLink } from "@/components/ui/pill-button";
import { SectionHeading } from "@/components/ui/section-heading";
import { localizedPath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

const CARD_STYLES = [
  "from-sky-400 via-sky-400 to-blue-400 shadow-[0_30px_60px_-30px_rgba(56,189,248,0.8)]",
  "from-brand-500 via-indigo-500 to-indigo-500 shadow-[0_30px_60px_-30px_rgba(79,70,229,0.8)]",
  "from-teal-400 via-teal-400 to-emerald-300 shadow-[0_30px_60px_-30px_rgba(45,212,191,0.8)]",
];
const ICONS = [ClipboardCheck, Stethoscope, Package];

export function Process({ t, locale }: { t: Dictionary; locale: Locale }) {
  const p = t.process;
  const assessmentPath = localizedPath(locale, "/get-started");

  return (
    <section id="process" className="relative bg-white py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading eyebrow={p.eyebrow} title={p.titleLine1} accent={p.titleLine2} subtitle={p.subtitle} />

        <ol className="mt-16 grid gap-5 md:grid-cols-3">
          {p.steps.map((step, i) => {
            const Icon = ICONS[i];
            return (
              <li key={step.title} className="reveal">
                <Link
                  href={assessmentPath}
                  className={`group relative flex h-full min-h-[300px] flex-col overflow-hidden rounded-[1.75rem] bg-gradient-to-br p-7 text-white ring-1 ring-white/20 transition-transform duration-500 hover:-translate-y-1.5 ${CARD_STYLES[i]}`}
                >
                  <span className="pointer-events-none absolute -right-16 -top-10 size-64 rounded-full bg-white/15" />
                  <span className="pointer-events-none absolute -bottom-24 right-10 size-56 rounded-full bg-white/10" />
                  <span className="pointer-events-none absolute -bottom-8 right-5 font-display text-[140px] font-extrabold leading-none tracking-[-0.08em] text-white/15">
                    {i + 1}
                  </span>
                  <div className="relative flex items-center justify-between">
                    <span className="font-display text-base font-bold">{step.step}</span>
                    <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:rotate-45" />
                  </div>
                  <span className="relative mt-8 grid size-12 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/30 backdrop-blur">
                    <Icon className="size-6" />
                  </span>
                  <h3 className="relative mt-5 font-display text-[28px] font-extrabold leading-tight tracking-[-0.03em]">
                    {step.title}
                  </h3>
                  <p className="relative mt-3 max-w-xs text-[14px] leading-relaxed text-white/90">{step.body}</p>
                  <span className="relative mt-auto pt-6">
                    <span className="inline-flex w-fit items-center rounded-full bg-white/20 px-3 py-1 text-[12px] font-semibold ring-1 ring-white/30">
                      {step.meta}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>

        <div className="mt-12 flex flex-col items-center gap-4 text-center">
          <PillLink href={assessmentPath} size="lg">
            {p.cta}
          </PillLink>
          <p className="text-[13px] text-muted">{p.ctaNote}</p>
        </div>
      </div>
    </section>
  );
}
