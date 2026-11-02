import { EvidenceCallout } from "@/components/landing/evidence-callout";
import { ArrowRight, Brain, Clock, HeartHandshake, Timer, Zap } from "@/components/landing/icons";
import { IngredientCard } from "@/components/landing/ingredient-card";
import { Reveal, RevealGroup, RevealItem } from "@/components/landing/motion";
import { ButtonLink, Eyebrow, Section } from "@/components/landing/ui";
import { type Locale, localizedPath } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { EVIDENCE_LINKS } from "@/lib/site";

/*
 * Spec §4: the QUINT 5-in-1 formulation section (page section 7, band 0). Eyebrow, H2, lead and a small
 * "five actives → one tablet" mark; five ingredient cards in the §4 order (3 + 2 on desktop, 2 columns on
 * tablet with dapoxetine full width, one column on mobile); the dapoxetine evidence callout; the trademark /
 * compounded-product footnote; and the assessment CTA. Copy comes verbatim from `t.quint`.
 */

/** Lucide icon per card, in §4 order: sildenafil, tadalafil, apomorphine, oxytocin, dapoxetine. */
const ICONS = [Zap, Clock, Brain, HeartHandshake, Timer] as const;

/** Desktop 6-column grid: three cards of span 2, then two of span 3. Tablet: 2 columns, the fifth spans both. */
const SPANS = [
  "lg:col-span-2",
  "lg:col-span-2",
  "lg:col-span-2",
  "lg:col-span-3",
  "md:col-span-2 lg:col-span-3",
] as const;

/** The highlighted addition: dapoxetine, the fifth active. */
const HIGHLIGHT_INDEX = 4;

export function QuintSection({ t, locale }: { t: Dictionary; locale: Locale }) {
  const q = t.quint;

  return (
    <Section id="quint" band={0} labelledBy="quint-title" className="overflow-hidden">
      {/* Soft blue wash behind the header and cards; decorative. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[720px] bg-[radial-gradient(55%_60%_at_85%_10%,rgba(43,127,255,0.14),transparent_70%)]"
      />

      <Reveal as="header" className="max-w-[46rem]">
        <Eyebrow>{q.eyebrow}</Eyebrow>
        <h2 id="quint-title" className="text-h2 mt-5 text-text-1 text-balance">
          <SentenceLines text={q.title} />
        </h2>
        <p className="text-body-lg mt-6 text-text-2">{q.lead}</p>
        <ConvergeMark label={q.convergeLabel} className="mt-8" />
      </Reveal>

      <RevealGroup as="ul" className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:mt-16 lg:grid-cols-6">
        {q.ingredients.map((ingredient, i) => (
          <RevealItem as="li" key={ingredient.name} className={SPANS[i] ?? "lg:col-span-2"}>
            <IngredientCard
              index={i + 1}
              name={ingredient.name}
              activeIn={ingredient.activeIn}
              activeInLabel={q.activeInLabel}
              title={ingredient.title}
              body={ingredient.body}
              chip={ingredient.chip}
              icon={ICONS[i] ?? Zap}
              highlighted={i === HIGHLIGHT_INDEX}
              newBadge={q.newBadge}
            />
          </RevealItem>
        ))}
      </RevealGroup>

      <Reveal className="mt-5 md:mt-6">
        <EvidenceCallout
          title={q.evidence.title}
          stats={q.evidence.stats}
          finePrint={q.evidence.finePrint}
          citation={q.evidence.citation}
          citationLinkLabel={q.evidence.citationLinkLabel}
          qualifier={q.evidence.qualifier}
          citationUrl={EVIDENCE_LINKS.dapoxetineTrial}
        />
      </Reveal>

      <Reveal className="mt-10 flex flex-col gap-8 lg:mt-12 lg:flex-row lg:items-center lg:justify-between lg:gap-16">
        <p className="text-fine max-w-[80ch] text-text-2">{q.footnote}</p>
        <ButtonLink
          variant="primary"
          href={localizedPath(locale, "/get-started")}
          className="w-full flex-none px-6 py-3 text-center text-balance whitespace-normal sm:w-auto sm:self-start sm:px-7 sm:whitespace-nowrap lg:self-center"
        >
          {q.cta}
          <ArrowRight className="hidden size-5 flex-none sm:block" />
        </ButtonLink>
      </Reveal>
    </Section>
  );
}

/**
 * "Meet QUINT. Five actives, one tablet." → the second sentence starts its own line from tablet width up, with
 * "QUINT" picked out in --brand-300. The text content is unchanged.
 */
function SentenceLines({ text }: { text: string }) {
  const cut = text.indexOf(". ");
  if (cut < 0) return text;
  const first = text.slice(0, cut + 1);
  const second = text.slice(cut + 2);
  const brand = first.indexOf("QUINT");
  return (
    <>
      {brand < 0 ? (
        first
      ) : (
        <>
          {first.slice(0, brand)}
          <span className="text-quint-300">QUINT</span>
          {first.slice(brand + 5)}
        </>
      )}{" "}
      <span className="sm:block">{second}</span>
    </>
  );
}

/**
 * 120 × 40 mark under the lead: five dots (one per active) whose paths converge into a single tablet outline.
 * The fifth dot — dapoxetine, the addition — is the brightest.
 */
function ConvergeMark({ label, className = "" }: { label: string; className?: string }) {
  const dots = [
    { y: 5, fill: "#2B7FFF" },
    { y: 12.5, fill: "#5AA6FF" },
    { y: 20, fill: "#8FD0FF" },
    { y: 27.5, fill: "#7CF2FF" },
    { y: 35, fill: "#F3F6FF" },
  ];
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 0 120 40"
      width="120"
      height="40"
      className={`block h-10 w-[120px] overflow-visible ${className}`}
    >
      <defs>
        <linearGradient id="quint-converge-line" x1="8" y1="0" x2="74" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#5AA6FF" stopOpacity="0.15" />
          <stop offset="1" stopColor="#5AA6FF" stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id="quint-converge-tablet" x1="0" y1="9" x2="0" y2="31" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#5AA6FF" stopOpacity="0.45" />
          <stop offset="1" stopColor="#2B7FFF" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      {dots.map((dot) => (
        <path
          key={dot.y}
          d={`M8 ${dot.y} C 36 ${dot.y}, 46 20, 73 20`}
          fill="none"
          stroke="url(#quint-converge-line)"
          strokeWidth="1"
          strokeLinecap="round"
        />
      ))}
      {dots.map((dot) => (
        <circle key={dot.y} cx="5" cy={dot.y} r="2.6" fill={dot.fill} />
      ))}
      {/* The tablet: 2:1 oblong, brand-400 outline, top highlight. */}
      <rect x="74" y="9" width="44" height="22" rx="11" fill="url(#quint-converge-tablet)" stroke="#5AA6FF" strokeWidth="1.25" />
      <path d="M82 13.5 C 88 11.6, 104 11.6, 110 13.5" fill="none" stroke="#8FD0FF" strokeOpacity="0.8" strokeWidth="1" strokeLinecap="round" />
      <text
        x="96"
        y="24.4"
        textAnchor="middle"
        fontSize="12"
        fontWeight="700"
        fill="#F3F6FF"
        fillOpacity="0.92"
        className="font-quint"
      >
        Q
      </text>
    </svg>
  );
}
