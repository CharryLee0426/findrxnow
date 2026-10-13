import { CheckCircle, Star } from "@/components/ui/icons";
import { Eyebrow } from "@/components/ui/section-heading";
import type { Dictionary } from "@/lib/i18n/dictionaries";

const AVATAR_STYLES = [
  "from-brand-400 to-brand-700",
  "from-heat-300 to-heat-600",
  "from-teal-300 to-teal-600",
  "from-indigo-400 to-violet-600",
];

type Review = Dictionary["testimonials"]["items"][number];

function Stars({ label }: { label: string }) {
  return (
    <span className="flex gap-0.5 text-amber-400" role="img" aria-label={label}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} className="size-3.5" />
      ))}
    </span>
  );
}

function ReviewCard({ review, index, t }: { review: Review; index: number; t: Dictionary["testimonials"] }) {
  const initials = review.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);
  return (
    <figure className="flex w-[300px] shrink-0 flex-col rounded-3xl bg-white p-6 shadow-card ring-1 ring-line sm:w-[340px]">
      <div className="flex items-center gap-3">
        <span
          className={`grid size-11 place-items-center rounded-full bg-gradient-to-br font-display text-sm font-extrabold text-white ${
            AVATAR_STYLES[index % AVATAR_STYLES.length]
          }`}
          aria-hidden="true"
        >
          {initials}
        </span>
        <div>
          <p className="text-[14px] font-semibold text-ink">{review.name}</p>
          <p className="text-[12px] text-muted">{review.location}</p>
        </div>
        <span className="ml-auto">
          <Stars label={t.starsLabel} />
        </span>
      </div>
      <p className="mt-5 font-display text-[16px] font-bold tracking-tight text-ink">{review.title}</p>
      <blockquote className="mt-2 text-[14px] leading-relaxed text-ink-soft">“{review.quote}”</blockquote>
      <figcaption className="mt-auto flex items-center gap-1.5 pt-5 text-[12px] font-medium text-emerald-600">
        <CheckCircle className="size-4" />
        {t.verified}
      </figcaption>
    </figure>
  );
}

function MarqueeRow({ reviews, offset, reverse, t }: { reviews: Review[]; offset: number; reverse?: boolean; t: Dictionary["testimonials"] }) {
  return (
    <div className="mask-fade-x group flex overflow-hidden py-3">
      <div
        className={`flex w-max gap-5 pr-5 group-hover:[animation-play-state:paused] ${reverse ? "animate-marquee-reverse" : "animate-marquee"}`}
      >
        {[...reviews, ...reviews].map((review, i) => (
          <div key={`${review.name}-${i}`} aria-hidden={i >= reviews.length ? true : undefined}>
            <ReviewCard review={review} index={offset + (i % reviews.length)} t={t} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function Testimonials({ t }: { t: Dictionary }) {
  const s = t.testimonials;
  const half = Math.ceil(s.items.length / 2);
  return (
    <section id="testimonials" className="relative overflow-hidden bg-white py-24 sm:py-32">
      <div
        className="pointer-events-none absolute inset-x-0 top-16 select-none text-center font-display text-[17vw] font-extrabold leading-[0.85] tracking-[-0.07em] text-slate-100/80"
        aria-hidden="true"
      >
        {s.watermark}
      </div>
      <div className="relative mx-auto max-w-3xl px-5 text-center sm:px-8">
        <div className="reveal">
          <Eyebrow>{s.eyebrow}</Eyebrow>
          <h2 className="mt-4 text-balance font-display text-[38px] font-extrabold leading-[1.02] tracking-[-0.05em] text-ink sm:text-5xl lg:text-[60px]">
            <span className="block">{s.titleLine1}</span>
            <span className="block">
              <span className="text-brand-600">{s.titleAccent}</span> {s.titleRest}
            </span>
          </h2>
        </div>
      </div>

      <div className="relative mt-14 space-y-2" style={{ ["--marquee-duration" as string]: "75s" }}>
        <MarqueeRow reviews={s.items.slice(0, half)} offset={0} t={s} />
        <MarqueeRow reviews={s.items.slice(half)} offset={half} reverse t={s} />
      </div>

      <div className="reveal relative mt-12 flex flex-col items-center gap-2 text-center">
        <span className="flex gap-1 text-amber-400" aria-hidden="true">
          {Array.from({ length: 5 }, (_, i) => (
            <Star key={i} className="size-6" />
          ))}
        </span>
        <p className="font-display text-lg font-extrabold tracking-tight text-ink">{s.ratingLabel}</p>
        <p className="text-sm text-muted">{s.ratingNote}</p>
      </div>
    </section>
  );
}
