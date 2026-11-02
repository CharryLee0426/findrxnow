"use client";

import { useInView } from "framer-motion";
import { useRef } from "react";
import { RevealGroup, RevealItem } from "@/components/landing/motion";

/*
 * Spec §5 DeliveryTimeline: an ordered list drawn as a vertical 2 px --line rail with 12 px --brand-400 dots;
 * the last dot (delivered) is --success and pulses (1.6 s CSS `animate-quint-pulse`). Mono day labels, title, body.
 *
 * The pulse is the only looping motion: it runs only while the list is on screen (IntersectionObserver via
 * framer-motion's useInView) and never under prefers-reduced-motion (`motion-reduce:animate-none`). Without
 * JavaScript the dot is simply static. Rows reveal with the shared 0.08 s stagger.
 */

export type DeliveryTimelineProps = { steps: { day: string; title: string; body: string }[]; label: string };

export function DeliveryTimeline({ steps, label }: DeliveryTimelineProps) {
  const ref = useRef<HTMLOListElement>(null);
  const onScreen = useInView(ref);
  const lastIndex = steps.length - 1;

  return (
    <RevealGroup>
      {/* role="list" keeps list semantics in Safari, which drops them for list-style: none. */}
      <ol ref={ref} role="list" aria-label={label} className="relative">
        {steps.map((step, i) => {
          const last = i === lastIndex;
          return (
            <RevealItem
              as="li"
              key={step.day}
              className="relative grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-5 pb-9 last:pb-0 sm:gap-x-6 sm:pb-10"
            >
              {/* Rail segment from this dot to the next one. */}
              {!last && (
                <span aria-hidden="true" className="absolute top-[1.375rem] bottom-[-0.375rem] left-[11px] w-0.5 rounded-full bg-hairline" />
              )}
              <span aria-hidden="true" className="relative flex h-6 w-6 items-center justify-center">
                {last && <span className="absolute inset-0 rounded-full bg-success/12" />}
                <span
                  className={[
                    "relative size-3 rounded-full",
                    last
                      ? `bg-success shadow-[0_0_14px_rgba(62,230,165,0.7)] ${onScreen ? "animate-quint-pulse motion-reduce:animate-none" : ""}`
                      : "bg-quint-400 shadow-[0_0_12px_rgba(90,166,255,0.65)]",
                  ].join(" ")}
                />
              </span>
              <div className="min-w-0">
                <p
                  className={`q-mono pt-[5px] text-[13px] leading-none font-medium tracking-[0.14em] ${last ? "text-success" : "text-quint-300"}`}
                >
                  {step.day}
                </p>
                <h3 className="text-h3 mt-3 text-balance text-text-1">{step.title}</h3>
                <p className="text-body mt-2 text-text-2">{step.body}</p>
              </div>
            </RevealItem>
          );
        })}
      </ol>
    </RevealGroup>
  );
}
