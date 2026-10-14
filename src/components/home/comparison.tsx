import { ArrowUpRight } from "@/components/ui/icons";
import { SectionHeading } from "@/components/ui/section-heading";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { EVIDENCE_LINKS } from "@/lib/site";

/**
 * Label facts for the approved products next to our own treatment. Each card keeps its own endpoints
 * (dosing time, response window, food), so nothing is drawn on a shared performance axis.
 */
export function Comparison({ t }: { t: Dictionary }) {
  const c = t.comparison;
  const labelled = [
    { ...c.viagra, href: EVIDENCE_LINKS.viagraLabel },
    { ...c.cialis, href: EVIDENCE_LINKS.cialisLabel },
  ];

  return (
    <section id="compare" className="relative overflow-hidden bg-canvas py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading eyebrow={c.eyebrow} title={c.titleLine1} accent={c.titleAccent} subtitle={c.subtitle} layout="inline" />

        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {labelled.map((product) => (
            <article key={product.name} className="reveal flex flex-col rounded-[2rem] bg-white p-7 shadow-card ring-1 ring-line">
              <span className="w-fit rounded-full bg-canvas px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-muted ring-1 ring-line">
                {c.labelChip}
              </span>
              <h3 className="mt-5 font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">{product.name}</h3>
              <p className="mt-1 text-[13px] font-medium text-muted">{product.generic}</p>
              <ul className="mt-6 space-y-3.5 border-t border-line pt-6">
                {product.facts.map((fact) => (
                  <li key={fact} className="flex gap-3 text-[14px] leading-relaxed text-ink-soft">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-500" />
                    {fact}
                  </li>
                ))}
              </ul>
              <a
                href={product.href}
                target="_blank"
                rel="noreferrer"
                className="mt-auto inline-flex w-fit items-center gap-1.5 pt-7 text-[13px] font-semibold text-brand-600 underline-offset-4 hover:underline"
              >
                {c.sourceLink}
                <ArrowUpRight className="size-3.5" />
              </a>
            </article>
          ))}

          <article className="reveal relative flex flex-col overflow-hidden rounded-[2rem] bg-navy-950 p-7 text-white shadow-card">
            <div className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-[radial-gradient(circle,rgba(255,106,61,0.35),transparent_65%)]" />
            <span className="relative w-fit rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-heat-300 ring-1 ring-white/15">
              {c.ours.status}
            </span>
            <h3 className="relative mt-5 font-display text-2xl font-extrabold tracking-[-0.03em]">{c.ours.name}</h3>
            <p className="relative mt-1 text-[13px] font-medium text-white/60">{c.ours.summary}</p>
            <ul className="relative mt-6 space-y-3.5 border-t border-white/10 pt-6">
              {c.ours.facts.map((fact) => (
                <li key={fact} className="flex gap-3 text-[14px] leading-relaxed text-white/80">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-heat-300" />
                  {fact}
                </li>
              ))}
            </ul>
          </article>
        </div>

        <p className="mt-6 max-w-4xl text-xs leading-relaxed text-muted">{c.footnote}</p>
      </div>
    </section>
  );
}
