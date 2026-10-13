import { CheckCircle } from "@/components/ui/icons";
import { PillLink } from "@/components/ui/pill-button";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export function FinalCta({ t, locale }: { t: Dictionary; locale: Locale }) {
  const c = t.finalCta;
  return (
    <section className="bg-white px-4 pb-20 sm:px-6 sm:pb-28">
      <div className="reveal relative mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] bg-navy-950 px-7 py-16 text-white sm:px-14 sm:py-20">
        <div className="pointer-events-none absolute -right-24 -top-32 size-[520px] rounded-full bg-[radial-gradient(circle,rgba(255,106,61,0.45),transparent_65%)]" />
        <div className="pointer-events-none absolute -bottom-40 left-1/4 size-[520px] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.55),transparent_65%)]" />
        <div className="pointer-events-none absolute inset-0 bg-scanlines opacity-60" />
        <div className="pointer-events-none absolute inset-0 bg-grain opacity-[0.06] mix-blend-overlay" />

        <div className="relative grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-white/55">{c.eyebrow}</p>
            <h2 className="mt-4 text-balance font-display text-[40px] font-extrabold leading-[1] tracking-[-0.05em] sm:text-6xl">
              <span className="block">{c.titleLine1}</span>
              <span className="text-gradient-heat block pb-1">{c.titleLine2}</span>
            </h2>
            <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-white/70">{c.subtitle}</p>
            <div className="mt-9">
              <PillLink href={`/${locale}/get-started`} variant="light" size="lg">
                {c.cta}
              </PillLink>
            </div>
          </div>
          <ul className="space-y-4">
            {c.perks.map((perk) => (
              <li
                key={perk}
                className="flex items-center gap-3 rounded-2xl bg-white/[0.06] px-5 py-4 text-[15px] font-medium ring-1 ring-white/10 backdrop-blur"
              >
                <CheckCircle className="size-5 text-heat-300" />
                {perk}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
