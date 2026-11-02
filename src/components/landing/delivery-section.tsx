import { DeliveryTimeline } from "@/components/landing/delivery-timeline";
import { Check, PackageIcon, Truck } from "@/components/landing/icons";
import { Reveal } from "@/components/landing/motion";
import { PackageBox } from "@/components/landing/package-box";
import { Badge, Eyebrow, Section } from "@/components/landing/ui";
import type { Dictionary } from "@/lib/i18n/dictionaries";

/*
 * Spec §3 section 8 "At your door in 7 days" (band 1): eyebrow, H2 and lead; then the PackageBox illustration
 * (480 px wide on desktop, full width on mobile) beside the Day 0 → Day 7 timeline, with the three delivery
 * badges under it. Stacked on mobile: header, package, timeline, badges. Copy comes verbatim from `t.delivery`.
 */

/** Icon per badge, in dictionary order: tracked, signature-free, plain packaging. */
const BADGE_ICONS = [Truck, Check, PackageIcon] as const;

export function DeliverySection({ t }: { t: Dictionary }) {
  const d = t.delivery;

  return (
    <Section id="delivery" band={1} labelledBy="delivery-title" className="overflow-hidden">
      <Reveal as="header" className="max-w-[46rem]">
        <Eyebrow>{d.eyebrow}</Eyebrow>
        <h2 id="delivery-title" className="text-h2 mt-5 text-balance text-text-1">
          {d.title}
        </h2>
        <p className="text-body-lg mt-6 text-text-2">{d.lead}</p>
      </Reveal>

      <div className="mt-8 grid items-center gap-y-8 sm:mt-12 sm:gap-y-12 lg:mt-16 lg:grid-cols-[minmax(0,480px)_minmax(0,1fr)] lg:gap-x-16 xl:gap-x-24">
        {/* Full-bleed on phones (the illustration's stage fades out at its edges); 480 px from tablet up. */}
        <Reveal className="relative -mx-5 sm:mx-auto sm:w-full sm:max-w-[480px]">
          <PackageBox alt={d.packageAlt} />
        </Reveal>

        <div className="lg:max-w-[34rem]">
          <DeliveryTimeline steps={d.steps} label={d.timelineLabel} />
          <ul role="list" className="mt-10 flex flex-wrap gap-2.5 sm:mt-12">
            {d.badges.map((badge, i) => {
              const Icon = BADGE_ICONS[i] ?? Check;
              return (
                <li key={badge}>
                  <Badge className="min-h-8 px-3.5">
                    <Icon className="size-3.5" />
                    {badge}
                  </Badge>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Section>
  );
}
