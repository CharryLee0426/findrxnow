import { ArrowUpRight, CheckCircle } from "@/components/ui/icons";
import { SectionHeading } from "@/components/ui/section-heading";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { ConnectionPhoto, DosingArt, TimingArt } from "./benefit-art";

const GLOWS = ["bg-brand-400/20", "bg-heat-300/30", "bg-brand-400/20"];

export function Benefits({ t }: { t: Dictionary }) {
  const b = t.benefits;
  const arts = [<DosingArt key="dosing" />, <ConnectionPhoto key="photo" alt={b.photoAlt} />, <TimingArt key="timing" rows={b.timing} />];

  return (
    <section id="benefits" className="relative bg-white pb-24 sm:pb-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading eyebrow={b.eyebrow} title={b.title} accent={b.accent} subtitle={b.subtitle} layout="inline" />
        <div className="mx-auto mt-14 max-w-4xl space-y-8">
          {b.items.map((item, i) => (
            <article
              key={item.title}
              className="reveal relative grid items-center gap-6 overflow-hidden rounded-[2rem] bg-white p-8 shadow-card ring-1 ring-line sm:p-10 md:grid-cols-[1.35fr_1fr]"
            >
              <div className={i % 2 ? "md:order-2" : ""}>
                <h3 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-[28px]">{item.title}</h3>
                <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">{item.body}</p>
                <ul className="mt-6 space-y-3">
                  {item.points.map((point) => (
                    <li key={point} className="flex items-center gap-3 text-[14px] text-ink-soft">
                      <CheckCircle className="size-[18px] shrink-0 text-brand-600" />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
              <div className={`relative flex justify-center ${i % 2 ? "md:order-1" : ""}`}>
                <div className={`absolute inset-x-8 bottom-4 h-24 rounded-full blur-3xl ${GLOWS[i]}`} />
                <div className="relative">{arts[i]}</div>
              </div>
              <ArrowUpRight className="absolute right-6 top-6 size-4 text-muted" />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
