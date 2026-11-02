import { Reveal, RevealGroup, RevealItem } from "@/components/landing/motion";
import { Section } from "@/components/landing/ui";
import type { Dictionary } from "@/lib/i18n/dictionaries";

/*
 * Spec §3 section 5: four numbered steps. Layout by breakpoint:
 * - mobile: vertical list, mono number in a narrow left column, title + body beside it;
 * - md (tablet): the same list widened into a spec-sheet row — number | title | body;
 * - lg+: four columns in a row, separated by 1 px --line rules, each opening with a short lit segment; a subgrid
 *   lines the titles and bodies up across columns even when one title wraps.
 * Rows are divided by 1 px hairlines at every size. Steps reveal with the shared 0.08 s stagger.
 */
export function HowItWorks({ t }: { t: Dictionary }) {
  const h = t.howItWorks;

  return (
    <Section id="how-it-works" band={1} labelledBy="how-it-works-title">
      <Reveal as="header" className="max-w-3xl">
        <h2 id="how-it-works-title" className="text-balance text-h2 text-text-1">
          {h.title}
        </h2>
      </Reveal>

      {/* role="list" keeps list semantics in Safari, which drops them for list-style: none. */}
      <RevealGroup className="mt-12 sm:mt-16 lg:mt-20">
        <ol role="list" className="border-b border-hairline lg:grid lg:grid-cols-4 lg:grid-rows-[auto_auto_auto] lg:border-b-0">
          {h.steps.map((step, i) => (
            <RevealItem
              as="li"
              key={step.title}
              className={[
                "relative grid grid-cols-[4.25rem_minmax(0,1fr)] gap-x-4 border-t border-hairline py-8",
                "md:grid-cols-[6.5rem_minmax(0,1fr)_minmax(0,1.2fr)] md:gap-x-8 md:py-10",
                "lg:row-span-3 lg:grid-cols-1 lg:grid-rows-subgrid lg:gap-0 lg:px-8 lg:pt-10 lg:pb-4 lg:first:pl-0 lg:last:pr-0 xl:px-10",
                i > 0 ? "lg:border-l" : "",
              ].join(" ")}
            >
              {/* Lit segment where the row's rule starts: reads as the step's position on a track. */}
              <span
                aria-hidden="true"
                className="absolute top-[-1px] left-0 h-px w-12 bg-quint-400 shadow-[0_0_12px_rgba(90,166,255,0.9)]"
              />
              {/* Decorative: the ordered list already announces each step's position. On mobile it spans the title
                  and body rows so a two-line title doesn't change the gap above the body. */}
              <span
                aria-hidden="true"
                className="q-mono row-span-2 text-[44px] leading-[0.9] font-medium tracking-[-0.06em] text-quint-400 tabular-nums [text-shadow:0_0_28px_rgba(90,166,255,0.35)] md:row-span-1 md:text-[56px] lg:text-[64px]"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="text-h3 text-balance text-text-1 lg:mt-10">{step.title}</h3>
              <p className="col-start-2 mt-3 text-body text-text-2 md:col-start-3 md:row-start-1 md:mt-0 md:pt-1 lg:col-start-1 lg:row-start-auto lg:mt-4 lg:pt-0">
                {step.body}
              </p>
            </RevealItem>
          ))}
        </ol>
      </RevealGroup>
    </Section>
  );
}
