"use client";

import { useUser } from "@clerk/nextjs";
import { useConvexAuth } from "convex/react";
import { useEffect, useState, type ReactNode } from "react";
import type { SaveStatus } from "@/components/assessment/result-view";
import { useI18n } from "@/components/providers/i18n-provider";
import { LanguageSwitcher } from "@/components/site/language-switcher";
import { Logo } from "@/components/site/logo";
import { ArrowUpRight } from "@/components/ui/icons";
import { useIsClient } from "@/components/ui/use-is-client";
import {
  AGE_RANGES,
  HEALTH_CONDITIONS,
  QUESTION_STEPS,
  scoreAssessment,
  SHIM_ITEMS,
  SHIM_VALUES,
  type AssessmentAnswers,
} from "@/lib/assessment";
import { isLocale, localeLabels, localizedPath, locales, type Locale } from "@/lib/i18n/config";
import { forgetLocale, readRememberedLocale } from "@/lib/i18n/preference";
import { previewQuery, scenarioAnswers, type PreviewSpec } from "@/lib/internal-preview";
import {
  MOCK_PROFILES,
  PROGRESS_PRESETS,
  SCENARIO_IDS,
  type MockProfileId,
  type ProgressPresetId,
  type ScenarioId,
} from "@/lib/mock-data";
import { clearPendingAssessment, usePendingAssessment } from "@/lib/pending-assessment";
import { PREVIEW_MESSAGE } from "./preview-renderer";

type Tab = "results" | "flow" | "dashboard" | "tools";
type Viewport = "desktop" | "mobile";

const TABS: Tab[] = ["results", "flow", "dashboard", "tools"];
const SAVE_STATUSES: SaveStatus[] = ["saved", "saving", "local", "linked", "idle"];

export function InternalConsole() {
  const { locale, t } = useI18n();
  const it = t.internal;
  const [tab, setTab] = useState<Tab>("results");
  const [previewLocale, setPreviewLocale] = useState<Locale>(locale);
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const [frameHeight, setFrameHeight] = useState(900);

  const [scenario, setScenario] = useState<ScenarioId | "custom">("moderate");
  const [customAnswers, setCustomAnswers] = useState<AssessmentAnswers>(() => scenarioAnswers("moderate"));
  const [signedIn, setSignedIn] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");

  const [prefill, setPrefill] = useState<ScenarioId | null>(null);
  const [startStep, setStartStep] = useState<number | null>(null);
  const [run, setRun] = useState(0);

  const [mockUser, setMockUser] = useState<MockProfileId>("google");
  const [dashboardAssessment, setDashboardAssessment] = useState<ScenarioId | null>("moderate");
  const [progress, setProgress] = useState<ProgressPresetId>("default");

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.data?.type !== PREVIEW_MESSAGE) return;
      if (typeof event.data.height === "number") setFrameHeight(Math.max(640, event.data.height));
      if (isLocale(event.data.locale)) setPreviewLocale(event.data.locale);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const answers = scenario === "custom" ? customAnswers : scenarioAnswers(scenario);
  const result = scoreAssessment(answers);

  const spec: PreviewSpec | null =
    tab === "results"
      ? { view: "result", answers, signedIn, save: saveStatus }
      : tab === "flow"
        ? { view: "flow", prefill, step: startStep, run }
        : tab === "dashboard"
          ? { view: "dashboard", user: mockUser, assessment: dashboardAssessment, progress }
          : null;
  const previewSrc = spec ? `${localizedPath(previewLocale, "/internal/preview")}?${previewQuery(spec)}` : null;

  return (
    <div className="min-h-[100svh] bg-canvas">
      <p className="bg-amber-400 px-4 py-2 text-center text-[11px] font-bold uppercase tracking-[0.18em] text-amber-950">
        {it.banner}
      </p>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <div className="flex items-center gap-5">
            <Logo locale={locale} />
            <div className="hidden border-l border-line pl-5 sm:block">
              <h1 className="font-display text-lg font-extrabold tracking-tight text-ink">{it.title}</h1>
              <p className="text-[12px] text-muted">{it.subtitle}</p>
            </div>
          </div>
          <LanguageSwitcher />
        </div>
        <nav className="mx-auto flex max-w-[1600px] gap-1 overflow-x-auto px-5 sm:px-8" aria-label={it.title}>
          {TABS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              aria-current={tab === id ? "page" : undefined}
              className={`whitespace-nowrap border-b-2 px-4 py-3 text-[13px] font-semibold transition-colors ${
                tab === id ? "border-brand-600 text-brand-700" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {it.tabs[id]}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto max-w-[1600px] px-5 py-8 sm:px-8">
        {tab === "tools" ? (
          <ToolsPanel />
        ) : (
          <div className="grid gap-8 xl:grid-cols-[340px_minmax(0,1fr)]">
            <aside className="space-y-5">
              {tab === "results" && (
                <>
                  <Panel title={it.scenarioList}>
                    <div className="space-y-2">
                      {SCENARIO_IDS.map((id) => {
                        const r = scoreAssessment(scenarioAnswers(id));
                        return (
                          <ChoiceRow key={id} selected={scenario === id} onSelect={() => setScenario(id)}>
                            <span className="flex-1">{it.scenarios[id]}</span>
                            <ScoreChip score={r.score} healthy={!r.needsTreatment} />
                          </ChoiceRow>
                        );
                      })}
                      <ChoiceRow
                        selected={scenario === "custom"}
                        onSelect={() => {
                          if (scenario !== "custom") setCustomAnswers(answers);
                          setScenario("custom");
                        }}
                      >
                        <span className="flex-1">{it.scenarios.custom}</span>
                      </ChoiceRow>
                    </div>
                  </Panel>

                  {scenario === "custom" && <CustomAnswersEditor answers={customAnswers} onChange={setCustomAnswers} />}

                  <Panel title={it.outcome}>
                    <dl className="grid grid-cols-2 gap-3 text-[13px]">
                      <Stat label={it.score} value={`${result.score} / 25`} />
                      <Stat label={it.outcome} value={t.result.severity[result.severity]} />
                      <Stat label="" value={result.needsTreatment ? it.needsTreatment : it.noTreatment} wide />
                      <Stat
                        label={it.flags}
                        value={result.safetyFlags.length ? result.safetyFlags.join(", ") : it.none}
                        wide
                      />
                    </dl>
                  </Panel>

                  <Panel title={it.session}>
                    <Segmented
                      options={[
                        { value: false, label: it.signedOut },
                        { value: true, label: it.signedIn },
                      ]}
                      value={signedIn}
                      onChange={setSignedIn}
                    />
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {SAVE_STATUSES.map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setSaveStatus(status)}
                          aria-pressed={saveStatus === status}
                          className={`rounded-full px-2.5 py-1 font-mono text-[11px] ring-1 transition-colors ${
                            saveStatus === status ? "bg-ink text-white ring-ink" : "bg-white text-ink-soft ring-line hover:ring-ink/30"
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </Panel>
                </>
              )}

              {tab === "flow" && (
                <Panel title={it.tabs.flow}>
                  <Field label={it.flow.prefill}>
                    <select
                      className="h-10 w-full rounded-xl bg-white px-3 text-[13px] ring-1 ring-line"
                      value={prefill ?? ""}
                      onChange={(event) => setPrefill((event.target.value || null) as ScenarioId | null)}
                    >
                      <option value="">{it.flow.noPrefill}</option>
                      {SCENARIO_IDS.map((id) => (
                        <option key={id} value={id}>
                          {it.scenarios[id]}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label={it.flow.startAt}>
                    <div className="flex flex-wrap gap-1.5">
                      {[null, ...QUESTION_STEPS.map((_, i) => i)].map((value) => (
                        <button
                          key={String(value)}
                          type="button"
                          onClick={() => setStartStep(value)}
                          aria-pressed={startStep === value}
                          className={`h-8 min-w-8 rounded-full px-2.5 text-[12px] font-semibold ring-1 transition-colors ${
                            startStep === value ? "bg-brand-600 text-white ring-brand-600" : "bg-white text-ink-soft ring-line"
                          }`}
                        >
                          {value === null ? it.flow.intro : `Q${value + 1}`}
                        </button>
                      ))}
                    </div>
                  </Field>
                  <button
                    type="button"
                    onClick={() => setRun((value) => value + 1)}
                    className="mt-2 h-10 w-full rounded-full bg-ink text-[13px] font-semibold text-white hover:bg-ink/85"
                  >
                    {it.flow.restart}
                  </button>
                  <p className="mt-3 text-[12px] text-muted">{it.flow.sandbox}</p>
                </Panel>
              )}

              {tab === "dashboard" && (
                <>
                  <Panel title={it.dashboard.user}>
                    <div className="space-y-2">
                      {(Object.keys(MOCK_PROFILES) as MockProfileId[]).map((id) => (
                        <ChoiceRow key={id} selected={mockUser === id} onSelect={() => setMockUser(id)}>
                          <span className="flex-1">{it.dashboard.users[id]}</span>
                        </ChoiceRow>
                      ))}
                    </div>
                  </Panel>
                  <Panel title={it.dashboard.assessment}>
                    <select
                      className="h-10 w-full rounded-xl bg-white px-3 text-[13px] ring-1 ring-line"
                      value={dashboardAssessment ?? ""}
                      onChange={(event) => setDashboardAssessment((event.target.value || null) as ScenarioId | null)}
                    >
                      <option value="">{it.dashboard.noAssessment}</option>
                      {SCENARIO_IDS.map((id) => (
                        <option key={id} value={id}>
                          {it.scenarios[id]}
                        </option>
                      ))}
                    </select>
                  </Panel>
                  <Panel title={it.dashboard.progress}>
                    <div className="space-y-2">
                      {(Object.keys(PROGRESS_PRESETS) as ProgressPresetId[]).map((id) => (
                        <ChoiceRow key={id} selected={progress === id} onSelect={() => setProgress(id)}>
                          <span className="flex-1">{it.dashboard.progressPresets[id]}</span>
                        </ChoiceRow>
                      ))}
                    </div>
                  </Panel>
                </>
              )}
            </aside>

            <section className="min-w-0">
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <span className="text-[12px] font-semibold text-muted">{it.previewLanguage}</span>
                <Segmented
                  options={locales.map((code) => ({ value: code, label: localeLabels[code].native }))}
                  value={previewLocale}
                  onChange={setPreviewLocale}
                />
                <span className="ml-2 text-[12px] font-semibold text-muted">{it.viewport}</span>
                <Segmented
                  options={[
                    { value: "desktop" as const, label: it.desktop },
                    { value: "mobile" as const, label: it.mobile },
                  ]}
                  value={viewport}
                  onChange={setViewport}
                />
                {previewSrc && (
                  <a
                    href={previewSrc}
                    target="_blank"
                    rel="noreferrer"
                    className="ml-auto inline-flex items-center gap-1.5 text-[12px] font-semibold text-brand-600 hover:underline"
                  >
                    <span className="max-w-[360px] truncate font-mono">{previewSrc}</span>
                    <ArrowUpRight className="size-3.5 shrink-0" />
                  </a>
                )}
              </div>

              {previewSrc && (
                <div className={viewport === "mobile" ? "mx-auto w-[390px] max-w-full" : "w-full"}>
                  <div
                    className={`overflow-hidden bg-white shadow-float ring-1 ring-line ${
                      viewport === "mobile" ? "rounded-[2.5rem] border-[10px] border-ink" : "rounded-2xl"
                    }`}
                  >
                    {viewport === "desktop" && (
                      <div className="flex h-9 items-center gap-1.5 border-b border-line bg-canvas px-4">
                        <span className="size-2.5 rounded-full bg-rose-300" />
                        <span className="size-2.5 rounded-full bg-amber-300" />
                        <span className="size-2.5 rounded-full bg-emerald-300" />
                      </div>
                    )}
                    <iframe
                      key={previewSrc}
                      src={previewSrc}
                      title={it.title}
                      className="block w-full"
                      style={{ height: viewport === "mobile" ? 760 : frameHeight }}
                    />
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

function CustomAnswersEditor({
  answers,
  onChange,
}: {
  answers: AssessmentAnswers;
  onChange: (answers: AssessmentAnswers) => void;
}) {
  const { t } = useI18n();
  const it = t.internal;
  return (
    <Panel title={it.scenarios.custom}>
      <p className="-mt-1 mb-4 text-[12px] text-muted">{it.customHint}</p>
      <Field label={it.age}>
        <select
          className="h-10 w-full rounded-xl bg-white px-3 text-[13px] ring-1 ring-line"
          value={answers.age}
          onChange={(event) => onChange({ ...answers, age: event.target.value as AssessmentAnswers["age"] })}
        >
          {AGE_RANGES.map((range) => (
            <option key={range} value={range}>
              {t.assessment.ageOptions[range]}
            </option>
          ))}
        </select>
      </Field>
      {SHIM_ITEMS.map((item) => (
        <Field key={item} label={t.assessment.questions[item].title}>
          <div className="flex gap-1.5">
            {SHIM_VALUES.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => onChange({ ...answers, [item]: value })}
                aria-pressed={answers[item] === value}
                className={`h-8 flex-1 rounded-lg text-[12px] font-bold ring-1 transition-colors ${
                  answers[item] === value ? "bg-brand-600 text-white ring-brand-600" : "bg-white text-ink-soft ring-line"
                }`}
              >
                {value}
              </button>
            ))}
          </div>
        </Field>
      ))}
      <Field label={it.conditions}>
        <div className="space-y-2">
          {HEALTH_CONDITIONS.map((condition) => (
            <label key={condition} className="flex items-center gap-2 text-[13px] text-ink-soft">
              <input
                type="checkbox"
                className="size-4 accent-brand-600"
                checked={answers.conditions.includes(condition)}
                onChange={(event) =>
                  onChange({
                    ...answers,
                    conditions: event.target.checked
                      ? [...answers.conditions, condition]
                      : answers.conditions.filter((c) => c !== condition),
                  })
                }
              />
              {t.assessment.conditionOptions[condition].label}
            </label>
          ))}
        </div>
      </Field>
    </Panel>
  );
}

function ToolsPanel() {
  const { locale, t } = useI18n();
  const it = t.internal;
  const { user, isLoaded } = useUser();
  const { isAuthenticated } = useConvexAuth();
  const pending = usePendingAssessment();
  const isClient = useIsClient();
  const [cleared, setCleared] = useState<string | null>(null);
  const rememberedLocale = isClient ? readRememberedLocale() : null;

  const routes = ["/", "/get-started", "/sign-in", "/sign-up", "/account", "/internal"];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title={it.session}>
        <pre className="overflow-x-auto rounded-xl bg-ink p-4 font-mono text-[12px] leading-relaxed text-emerald-200">
          {JSON.stringify(
            {
              clerk: isLoaded ? (user ? { id: user.id, email: user.primaryEmailAddress?.emailAddress } : "signed out") : "loading",
              convexAuthenticated: isAuthenticated,
              pageLocale: locale,
              NEXT_LOCALE: rememberedLocale,
            },
            null,
            2,
          )}
        </pre>
      </Panel>

      <Panel title={it.tools.pending}>
        <pre className="overflow-x-auto rounded-xl bg-ink p-4 font-mono text-[12px] leading-relaxed text-emerald-200">
          {pending
            ? JSON.stringify(
                {
                  saved: pending.saved,
                  locale: pending.locale,
                  score: scoreAssessment(pending.answers).score,
                  createdAt: new Date(pending.createdAt).toISOString(),
                },
                null,
                2,
              )
            : it.tools.noPending}
        </pre>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              clearPendingAssessment();
              setCleared("pending");
            }}
            className="h-10 rounded-full bg-ink px-4 text-[13px] font-semibold text-white hover:bg-ink/85"
          >
            {cleared === "pending" ? `✓ ${it.tools.cleared}` : it.tools.clearPending}
          </button>
          <button
            type="button"
            onClick={() => {
              forgetLocale();
              setCleared("locale");
            }}
            className="h-10 rounded-full px-4 text-[13px] font-semibold text-ink ring-1 ring-line hover:bg-white"
          >
            {cleared === "locale" ? `✓ ${it.tools.cleared}` : it.tools.clearLocale}
          </button>
        </div>
        <p className="mt-3 text-[12px] text-muted">{it.tools.clearLocaleHelp}</p>
      </Panel>

      <Panel title={it.tools.testAccounts}>
        <p className="text-[13px] leading-relaxed text-ink-soft">{it.tools.testAccountsHelp}</p>
        <code className="mt-3 inline-block rounded-lg bg-canvas px-3 py-2 font-mono text-[12px] text-ink ring-1 ring-line">
          tester+clerk_test@example.com · 424242
        </code>
      </Panel>

      <Panel title={it.tools.routes}>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2">
          {locales.map((code) =>
            routes.map((route) => {
              const href = localizedPath(code, route);
              return (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-[12px] text-brand-600 hover:underline"
                >
                  {href}
                </a>
              );
            }),
          )}
        </div>
      </Panel>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-line">
      <h2 className="mb-4 text-[11px] font-bold uppercase tracking-[0.18em] text-muted">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mb-4 last:mb-0">
      <p className="mb-1.5 line-clamp-2 text-[12px] font-medium text-ink-soft">{label}</p>
      {children}
    </div>
  );
}

function ChoiceRow({ selected, onSelect, children }: { selected: boolean; onSelect: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium ring-1 transition-colors ${
        selected ? "bg-brand-50 text-brand-800 ring-brand-400" : "bg-white text-ink ring-line hover:ring-brand-200"
      }`}
    >
      <span className={`size-2 shrink-0 rounded-full ${selected ? "bg-brand-600" : "bg-line"}`} />
      {children}
    </button>
  );
}

function ScoreChip({ score, healthy }: { score: number; healthy: boolean }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${
        healthy ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
      }`}
    >
      {score}
    </span>
  );
}

function Stat({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={`rounded-xl bg-canvas px-3 py-2.5 ring-1 ring-line ${wide ? "col-span-2" : ""}`}>
      {label && <dt className="text-[11px] text-muted">{label}</dt>}
      <dd className="font-semibold text-ink">{value}</dd>
    </div>
  );
}

function Segmented<T extends string | boolean>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="inline-flex rounded-full bg-white p-1 ring-1 ring-line">
      {options.map((option) => (
        <button
          key={String(option.value)}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={option.value === value}
          className={`rounded-full px-3 py-1 text-[12px] font-semibold transition-colors ${
            option.value === value ? "bg-ink text-white" : "text-ink-soft hover:text-ink"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
