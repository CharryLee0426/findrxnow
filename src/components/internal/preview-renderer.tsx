"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type MouseEvent, type ReactNode } from "react";
import { DashboardView, type DashboardAssessment } from "@/components/account/dashboard-view";
import { QuestionnaireFlow } from "@/components/assessment/questionnaire-flow";
import { AssessmentResultView } from "@/components/assessment/result-view";
import { I18nProvider, useI18n } from "@/components/providers/i18n-provider";
import { LanguageSwitcher } from "@/components/site/language-switcher";
import { Logo } from "@/components/site/logo";
import { MinimalHeader } from "@/components/site/minimal-header";
import { scoreAssessment, type AssessmentResult } from "@/lib/assessment";
import { switchLocaleInPath, type Locale } from "@/lib/i18n/config";
import { parsePreview, scenarioAnswers, type PreviewSpec } from "@/lib/internal-preview";
import { MOCK_PROFILES, PROGRESS_PRESETS } from "@/lib/mock-data";

export const PREVIEW_MESSAGE = "vigor-preview";

const noop = () => {};

/** Renders one QA state from the query string. Embedded by the internal console in an iframe. */
export function PreviewRenderer() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const { locale, t } = useI18n();
  const spec = useMemo(() => parsePreview(new URLSearchParams(searchParams.toString())), [searchParams]);
  const embedded = typeof window !== "undefined" && window.parent !== window;

  useEffect(() => {
    if (window.parent === window) return;
    const report = () =>
      window.parent.postMessage(
        { type: PREVIEW_MESSAGE, height: document.documentElement.scrollHeight },
        window.location.origin,
      );
    const observer = new ResizeObserver(report);
    observer.observe(document.body);
    report();
    return () => observer.disconnect();
  }, []);

  // Switch the preview language without saving a preference: tell the console, or navigate when standalone.
  const switchPreviewLocale = useCallback(
    (next: Locale) => {
      if (embedded) window.parent.postMessage({ type: PREVIEW_MESSAGE, locale: next }, window.location.origin);
      else router.replace(`${switchLocaleInPath(pathname, next)}?${searchParams.toString()}`);
    },
    [embedded, pathname, router, searchParams],
  );

  // Previews are inert: links don't navigate, buttons and form controls still work.
  const blockLinks = (event: MouseEvent) => {
    if ((event.target as HTMLElement).closest("a[href]")) event.preventDefault();
  };

  return (
    <I18nProvider locale={locale} dictionary={t} onSwitchLocale={switchPreviewLocale}>
      <div onClickCapture={blockLinks}>
        {spec.view === "result" && <ResultPreview spec={spec} />}
        {spec.view === "flow" && <FlowPreview spec={spec} />}
        {spec.view === "dashboard" && <DashboardPreview spec={spec} />}
      </div>
    </I18nProvider>
  );
}

function PageFrame({ children, banner }: { children: ReactNode; banner?: string }) {
  const { locale, t } = useI18n();
  return (
    <div className="min-h-[100svh] bg-white">
      {banner && (
        <p className="bg-amber-100 px-4 py-1.5 text-center text-[11px] font-bold uppercase tracking-[0.16em] text-amber-900">
          {banner}
        </p>
      )}
      <MinimalHeader t={t} locale={locale} />
      <main className="relative">
        <div className="bg-halo pointer-events-none absolute inset-x-0 top-0 h-80" />
        <div className="relative mx-auto max-w-xl px-5 pb-24 pt-10 sm:pt-14">{children}</div>
      </main>
    </div>
  );
}

function ResultPreview({ spec }: { spec: Extract<PreviewSpec, { view: "result" }> }) {
  const result = useMemo(() => scoreAssessment(spec.answers), [spec.answers]);
  return (
    <PageFrame>
      <AssessmentResultView result={result} signedIn={spec.signedIn} saveStatus={spec.save} onRetake={noop} />
    </PageFrame>
  );
}

function FlowPreview({ spec }: { spec: Extract<PreviewSpec, { view: "flow" }> }) {
  const { t } = useI18n();
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const initialAnswers = useMemo(() => (spec.prefill ? scenarioAnswers(spec.prefill) : undefined), [spec.prefill]);

  return (
    <PageFrame banner={t.internal.flow.sandbox}>
      {result ? (
        <AssessmentResultView result={result} signedIn={false} onRetake={() => setResult(null)} />
      ) : (
        <QuestionnaireFlow
          key={`${spec.run}-${spec.prefill}-${spec.step}`}
          onComplete={(answers) => setResult(scoreAssessment(answers))}
          initialAnswers={initialAnswers}
          initialIndex={spec.step ?? undefined}
          showIntro={spec.step === null}
        />
      )}
    </PageFrame>
  );
}

function DashboardPreview({ spec }: { spec: Extract<PreviewSpec, { view: "dashboard" }> }) {
  const { locale } = useI18n();
  const profile = MOCK_PROFILES[spec.user];
  const assessment = useMemo<DashboardAssessment | null>(() => {
    if (!spec.assessment) return null;
    const answers = scenarioAnswers(spec.assessment);
    return { ...scoreAssessment(answers), answers, submittedAt: Date.UTC(2026, 9, 12, 16, 30) };
  }, [spec.assessment]);

  return (
    <div className="min-h-[100svh] bg-canvas">
      <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Logo locale={locale} />
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-brand-400 to-brand-700 text-[12px] font-bold text-white">
              {(profile.fullName ?? profile.email ?? "?")[0]}
            </span>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-8 sm:pt-14">
        <DashboardView
          profile={profile}
          assessment={assessment}
          progress={PROGRESS_PRESETS[spec.progress]}
          onManageAccount={noop}
          onSignOut={noop}
        />
      </main>
    </div>
  );
}
