"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/providers/i18n-provider";
import { ArrowLeft, Check, Clock, Lock, Shield } from "@/components/ui/icons";
import { PillButton } from "@/components/ui/pill-button";
import { useIsClient } from "@/components/ui/use-is-client";
import {
  AGE_RANGES,
  HEALTH_CONDITIONS,
  isCompleteAnswers,
  QUESTION_STEPS,
  SHIM_SCALES,
  SHIM_VALUES,
  type AssessmentAnswers,
  type HealthCondition,
  type QuestionStep,
  type ShimItem,
} from "@/lib/assessment";
import { format } from "@/lib/i18n/format";

type Screen = { kind: "intro" } | { kind: "question"; index: number } | { kind: "analyzing" };

type Draft = { answers: Partial<AssessmentAnswers>; index: number };

const ADVANCE_DELAY_MS = 260;
const ANALYZING_MS = 1700;

function readDraft(key: string): Draft | null {
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

type FlowProps = {
  onComplete: (answers: AssessmentAnswers) => void;
  initialAnswers?: Partial<AssessmentAnswers>;
  /** Jump straight to a question (used by the internal sandbox). */
  initialIndex?: number;
  /** sessionStorage key for keeping progress across reloads and language switches. */
  persistKey?: string;
  showIntro?: boolean;
};

export function QuestionnaireFlow(props: FlowProps) {
  // The draft lives in sessionStorage, so it can only be read after hydration; remount once it's available.
  const isClient = useIsClient();
  const draft = isClient && props.persistKey ? readDraft(props.persistKey) : null;
  return <Flow key={isClient ? "client" : "server"} {...props} draft={draft} />;
}

function Flow({
  onComplete,
  initialAnswers,
  initialIndex,
  persistKey,
  showIntro = true,
  draft,
}: FlowProps & { draft: Draft | null }) {
  const { t } = useI18n();
  const a = t.assessment;
  const resumeIndex = draft && draft.index > 0 ? Math.min(draft.index, QUESTION_STEPS.length - 1) : null;
  const [answers, setAnswers] = useState<Partial<AssessmentAnswers>>(
    () => (resumeIndex !== null ? draft?.answers : initialAnswers) ?? {},
  );
  const [screen, setScreen] = useState<Screen>(() => {
    if (resumeIndex !== null) return { kind: "question", index: resumeIndex };
    return initialIndex !== undefined || !showIntro ? { kind: "question", index: initialIndex ?? 0 } : { kind: "intro" };
  });
  const advancing = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!persistKey || screen.kind !== "question") return;
    window.sessionStorage.setItem(persistKey, JSON.stringify({ answers, index: screen.index } satisfies Draft));
  }, [persistKey, answers, screen]);

  useEffect(() => {
    if (screen.kind !== "analyzing") return;
    const timer = window.setTimeout(() => {
      if (persistKey) window.sessionStorage.removeItem(persistKey);
      if (isCompleteAnswers(answers)) onCompleteRef.current(answers);
    }, ANALYZING_MS);
    return () => window.clearTimeout(timer);
  }, [screen, answers, persistKey]);

  const goTo = (index: number) => {
    advancing.current = false;
    if (index >= QUESTION_STEPS.length) setScreen({ kind: "analyzing" });
    else if (index < 0) setScreen({ kind: "intro" });
    else setScreen({ kind: "question", index });
  };

  if (screen.kind === "intro") {
    return (
      <div className="animate-fade-up">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-brand-600">{a.intro.eyebrow}</p>
        <h1 className="mt-4 text-balance font-display text-[34px] font-extrabold leading-[1.05] tracking-[-0.045em] text-ink sm:text-[44px]">
          {a.intro.title}
        </h1>
        <p className="mt-4 flex items-center gap-2 text-[14px] font-medium text-ink-soft">
          <Clock className="size-4 text-brand-600" />
          {a.intro.subtitle}
        </p>
        <ul className="mt-8 space-y-3">
          {a.intro.points.map((point) => (
            <li key={point} className="flex items-start gap-3 rounded-2xl bg-canvas px-4 py-3.5 text-[14px] text-ink-soft ring-1 ring-line">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-600 text-white">
                <Check className="size-3" strokeWidth={3} />
              </span>
              {point}
            </li>
          ))}
        </ul>
        <PillButton size="lg" className="mt-10 w-full sm:w-auto" onClick={() => goTo(0)}>
          {a.intro.start}
        </PillButton>
        <p className="mt-6 flex items-start gap-2 text-[12px] leading-relaxed text-muted">
          <Lock className="mt-0.5 size-3.5 shrink-0" />
          {a.intro.fine}
        </p>
      </div>
    );
  }

  if (screen.kind === "analyzing") {
    return <Analyzing />;
  }

  const step = QUESTION_STEPS[screen.index];

  return (
    <div>
      <div className="flex gap-1.5" aria-hidden="true">
        {QUESTION_STEPS.map((id, i) => (
          <span
            key={id}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i <= screen.index ? "bg-brand-500" : "bg-line"}`}
          />
        ))}
      </div>
      <div className="mt-5 flex items-center justify-between text-[12px] font-semibold text-muted">
        <button
          type="button"
          onClick={() => goTo(screen.index - 1)}
          className="inline-flex items-center gap-1.5 rounded-full py-1 pr-2 transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" />
          {t.common.back}
        </button>
        <span aria-live="polite">{format(a.progress, { current: screen.index + 1, total: QUESTION_STEPS.length })}</span>
      </div>

      <div key={step} className="mt-8 animate-fade-up">
        <QuestionScreen
          step={step}
          answers={answers}
          onAnswer={(next, advance) => {
            if (advancing.current) return;
            setAnswers(next);
            if (advance) {
              advancing.current = true;
              const nextIndex = screen.index + 1;
              window.setTimeout(() => goTo(nextIndex), ADVANCE_DELAY_MS);
            }
          }}
          onContinue={() => goTo(screen.index + 1)}
        />
      </div>
    </div>
  );
}

function QuestionScreen({
  step,
  answers,
  onAnswer,
  onContinue,
}: {
  step: QuestionStep;
  answers: Partial<AssessmentAnswers>;
  onAnswer: (answers: Partial<AssessmentAnswers>, advance: boolean) => void;
  onContinue: () => void;
}) {
  const { t } = useI18n();
  const a = t.assessment;
  const question = a.questions[step];
  const isShim = step !== "age" && step !== "conditions";

  return (
    <fieldset>
      <legend className="contents">
        {isShim && <span className="text-[12px] font-bold uppercase tracking-[0.18em] text-brand-600">{a.timeframe}</span>}
        <span className="mt-2 block text-balance font-display text-[26px] font-extrabold leading-[1.15] tracking-[-0.035em] text-ink sm:text-[30px]">
          {question.title}
        </span>
      </legend>
      {question.help && <p className="mt-3 text-[14px] text-muted">{question.help}</p>}

      <div className="mt-7 space-y-2.5">
        {step === "age" &&
          AGE_RANGES.map((range) => (
            <OptionButton
              key={range}
              label={a.ageOptions[range]}
              selected={answers.age === range}
              onSelect={() => onAnswer({ ...answers, age: range }, true)}
            />
          ))}

        {isShim &&
          SHIM_VALUES.map((value) => (
            <OptionButton
              key={value}
              label={a.scales[SHIM_SCALES[step as ShimItem]][value - 1]}
              selected={answers[step as ShimItem] === value}
              onSelect={() => onAnswer({ ...answers, [step]: value }, true)}
            />
          ))}

        {step === "conditions" && <ConditionsQuestion answers={answers} onAnswer={onAnswer} onContinue={onContinue} />}
      </div>
    </fieldset>
  );
}

function OptionButton({
  label,
  help,
  selected,
  onSelect,
  multi = false,
}: {
  label: string;
  help?: string;
  selected: boolean;
  onSelect: () => void;
  multi?: boolean;
}) {
  return (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={selected}
      onClick={onSelect}
      className={`group flex w-full items-center gap-4 rounded-2xl px-5 py-4 text-left ring-1 transition-all duration-200 ${
        selected
          ? "bg-brand-50 ring-2 ring-brand-500"
          : "bg-white ring-line hover:-translate-y-px hover:ring-brand-300 hover:shadow-[0_10px_30px_-18px_rgba(37,99,235,0.6)]"
      }`}
    >
      <span
        className={`grid size-5 shrink-0 place-items-center border-2 transition-colors ${multi ? "rounded-md" : "rounded-full"} ${
          selected ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 bg-white group-hover:border-brand-400"
        }`}
      >
        {selected && <Check className="size-3" strokeWidth={3.5} />}
      </span>
      <span>
        <span className="block text-[15px] font-semibold text-ink">{label}</span>
        {help && <span className="mt-0.5 block text-[13px] text-muted">{help}</span>}
      </span>
    </button>
  );
}

function ConditionsQuestion({
  answers,
  onAnswer,
  onContinue,
}: {
  answers: Partial<AssessmentAnswers>;
  onAnswer: (answers: Partial<AssessmentAnswers>, advance: boolean) => void;
  onContinue: () => void;
}) {
  const { t } = useI18n();
  const options = t.assessment.conditionOptions;
  const selected = answers.conditions;
  const noneSelected = selected !== undefined && selected.length === 0;

  const toggle = (condition: HealthCondition) => {
    const current = selected ?? [];
    const next = current.includes(condition) ? current.filter((c) => c !== condition) : [...current, condition];
    onAnswer({ ...answers, conditions: next.length ? next : undefined }, false);
  };

  return (
    <>
      {HEALTH_CONDITIONS.map((condition) => (
        <OptionButton
          key={condition}
          multi
          label={options[condition].label}
          help={options[condition].help}
          selected={selected?.includes(condition) ?? false}
          onSelect={() => toggle(condition)}
        />
      ))}
      <OptionButton
        multi
        label={options.none.label}
        selected={noneSelected}
        onSelect={() => onAnswer({ ...answers, conditions: noneSelected ? undefined : [] }, false)}
      />
      <div className="pt-6">
        <PillButton size="lg" className="w-full" disabled={selected === undefined} onClick={onContinue}>
          {t.common.continue}
        </PillButton>
      </div>
    </>
  );
}

function Analyzing() {
  const { t } = useI18n();
  const [done, setDone] = useState(0);

  useEffect(() => {
    const timers = t.assessment.analyzing.steps.map((_, i) =>
      window.setTimeout(() => setDone(i + 1), ((i + 1) * ANALYZING_MS) / (t.assessment.analyzing.steps.length + 1)),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [t]);

  return (
    <div className="flex flex-col items-center py-10 text-center animate-fade-up" role="status">
      <div className="relative grid size-24 place-items-center">
        <span className="absolute inset-0 rounded-full bg-brand-400/30 animate-pulse-ring" />
        <span className="absolute inset-0 rounded-full bg-brand-400/20 animate-pulse-ring [animation-delay:0.7s]" />
        <span className="relative grid size-16 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-glow">
          <Shield className="size-7" />
        </span>
      </div>
      <p className="mt-8 font-display text-2xl font-extrabold tracking-tight text-ink">{t.assessment.analyzing.title}</p>
      <ul className="mt-6 space-y-3 text-left">
        {t.assessment.analyzing.steps.map((label, i) => (
          <li
            key={label}
            className={`flex items-center gap-3 text-[14px] transition-colors duration-300 ${i < done ? "text-ink" : "text-muted/60"}`}
          >
            <span
              className={`grid size-5 place-items-center rounded-full transition-colors duration-300 ${
                i < done ? "bg-emerald-500 text-white" : "bg-line"
              }`}
            >
              {i < done && <Check className="size-3" strokeWidth={3} />}
            </span>
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}
