import { Alert, ArrowUpRight, ClipboardCheck, HeartPulse, Stethoscope } from "@/components/ui/icons";
import { Eyebrow } from "@/components/ui/section-heading";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { EVIDENCE_LINKS } from "@/lib/site";

const ICONS = [Alert, Stethoscope, HeartPulse, ClipboardCheck];

/** Label-based safety summary. Intentionally not animated: it must be readable on first paint. */
export function SafetyInfo({ t }: { t: Dictionary }) {
  const s = t.safety;
  const labels = [
    { label: s.labels.viagra, href: EVIDENCE_LINKS.viagraLabel },
    { label: s.labels.cialis, href: EVIDENCE_LINKS.cialisLabel },
  ];

  return (
    <section id="safety" className="bg-canvas py-20 sm:py-24" aria-labelledby="safety-title">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-8 lg:grid-cols-[1fr_1.7fr] lg:gap-16">
        <div>
          <Eyebrow>{s.eyebrow}</Eyebrow>
          <h2
            id="safety-title"
            className="mt-4 text-balance font-display text-[32px] font-extrabold leading-[1.05] tracking-[-0.045em] text-ink sm:text-[40px]"
          >
            {s.title}
          </h2>
          <p className="mt-5 text-[15px] leading-relaxed text-ink-soft">{s.intro}</p>
          <ul className="mt-6 space-y-2 text-[13px]">
            {labels.map(({ label, href }) => (
              <li key={href}>
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-brand-600 underline-offset-4 hover:underline"
                >
                  {label}
                  <ArrowUpRight className="size-3.5" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {s.items.map((item, i) => {
              const Icon = ICONS[i];
              return (
                <li key={item.title} className="rounded-3xl bg-white p-6 ring-1 ring-line">
                  <Icon className={`size-5 ${i === 0 ? "text-rose-500" : "text-brand-600"}`} />
                  <h3 className="mt-4 font-display text-[16px] font-bold tracking-tight text-ink">{item.title}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">{item.body}</p>
                </li>
              );
            })}
          </ul>
          <p className="mt-5 text-[13px] leading-relaxed text-muted">{s.more}</p>
        </div>
      </div>
    </section>
  );
}
