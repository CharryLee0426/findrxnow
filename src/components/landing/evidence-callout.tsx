import { CountUp } from "@/components/landing/count-up";
import { ExternalLink } from "@/components/landing/icons";

/*
 * Spec §4 / §5 EvidenceCallout: the dapoxetine study block inside the QUINT section. Full-width glass card on the
 * --bg-2 surface with a blue left rule; title, three stats (row on desktop, stacked below), then — under a 1 px
 * rule — the study fine print, the PubMed citation and the always-visible qualifier line.
 *
 * Claims rule (§7): every stat prints exactly as the dictionary has it. Screen readers get the whole value as one
 * string; the visual numeral is split into styled spans (leading number large and counting up on entry, the rest
 * smaller) that settle on the same contiguous text and never wrap mid-value.
 */

export type EvidenceCalloutProps = {
  title: string;
  stats: { value: string; label: string }[];
  finePrint: string;
  /** Visible citation text, linked to citationUrl. */
  citation: string;
  citationLinkLabel: string;
  qualifier: string;
  citationUrl: string;
  /** id for the title, so a wrapper can reference it. */
  titleId?: string;
  className?: string;
};

/** "5.2 min vs 3.4" → ["5.2", " min vs 3.4"]; "56.5 %" → ["56.5", " %"]. Values without a leading number stay whole. */
function splitValue(value: string): [string, string] {
  const match = /^(\d[\d.,]*)(.*)$/.exec(value);
  return match ? [match[1], match[2]] : [value, ""];
}

/** A number and its unit ("+53 %", "9.2 %", "30–60 mg"): kept on one line without changing a character. */
const NUMBER_WITH_UNIT = /(\d[\d.,–-]*\s(?:%|mg|min)(?![A-Za-zÀ-ÿ]))/;

/** Renders `text` verbatim, wrapping each number + unit pair in a nowrap span so "%" never orphans onto a new line. */
function KeepUnits({ text }: { text: string }) {
  const parts = text.split(NUMBER_WITH_UNIT);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

export function EvidenceCallout({
  title,
  stats,
  finePrint,
  citation,
  citationLinkLabel,
  qualifier,
  citationUrl,
  titleId = "quint-evidence-title",
  className = "",
}: EvidenceCalloutProps) {
  return (
    <div
      role="group"
      aria-labelledby={titleId}
      className={`glass-card relative overflow-hidden bg-bg-2 bg-[radial-gradient(90%_120%_at_0%_0%,rgba(43,127,255,0.16),transparent_55%)] px-6 py-8 sm:px-10 sm:py-10 lg:px-14 lg:py-14 ${className}`}
    >
      {/* Blue left rule. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-[linear-gradient(180deg,var(--brand-300),var(--brand-500)_55%,rgba(43,127,255,0.35))] shadow-[0_0_24px_rgba(43,127,255,0.7)]"
      />

      <h3 id={titleId} className="text-h3 max-w-[22ch] text-text-1 text-balance">
        {title}
      </h3>

      <ul role="list" className="mt-8 grid gap-0 lg:mt-12 lg:grid-cols-[1.3fr_1fr_1fr] lg:gap-10">
        {stats.map((stat, i) => {
          const [numeral, rest] = splitValue(stat.value);
          return (
            <li
              key={stat.value}
              className={`flex flex-col gap-3 border-hairline py-6 first:pt-0 last:pb-0 md:flex-row md:items-center md:gap-8 lg:flex-col lg:items-stretch lg:gap-4 lg:py-0 ${
                i > 0 ? "border-t lg:border-t-0 lg:border-l lg:pl-10" : ""
              }`}
            >
              <p className="text-stat flex-none font-quint whitespace-nowrap text-text-1 tabular-nums md:min-w-[17rem] lg:min-w-0">
                <span className="sr-only">{stat.value}</span>
                <span aria-hidden="true">
                  <CountUp
                    value={numeral}
                    suffix={rest || undefined}
                    className="bg-[linear-gradient(180deg,#ffffff_0%,var(--brand-300)_100%)] bg-clip-text text-transparent"
                    suffixClassName="text-[0.34em] font-semibold tracking-[-0.01em] text-quint-300"
                  />
                </span>
              </p>
              <p className="text-body max-w-[34ch] text-text-2">
                <KeepUnits text={stat.label} />
              </p>
            </li>
          );
        })}
      </ul>

      <div className="mt-10 border-t border-hairline pt-8 lg:mt-14">
        <p className="text-fine max-w-[92ch] text-text-2">
          <KeepUnits text={finePrint} />
        </p>
        <a
          href={citationUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-fine group -mx-1 mt-1 inline-block rounded-sm px-1 py-2.5 font-medium text-quint-300 underline decoration-quint-300/40 underline-offset-4 transition-colors hover:text-text-1 hover:decoration-text-1"
        >
          {citation}
          <span className="sr-only"> {citationLinkLabel}</span>
          <ExternalLink className="ml-1.5 inline-block size-4 align-[-2px] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </a>
        <p className="text-body mt-5 max-w-[80ch] border-l-2 border-quint-400/60 pl-4 text-text-2">
          <KeepUnits text={qualifier} />
        </p>
      </div>
    </div>
  );
}
