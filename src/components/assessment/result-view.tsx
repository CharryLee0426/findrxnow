"use client";

import Link from "next/link";
import { useI18n } from "@/components/providers/i18n-provider";
import { Alert, CheckCircle, HeartPulse, Lock, Sparkle, Stethoscope } from "@/components/ui/icons";
import { PillLink } from "@/components/ui/pill-button";
import type { AssessmentResult, Severity } from "@/lib/assessment";
import { localizedPath } from "@/lib/i18n/config";
import { format, formatList } from "@/lib/i18n/format";
import { ScoreGauge } from "./score-gauge";

export type SaveStatus = "idle" | "saving" | "saved" | "linked" | "local";

const SEVERITY_BADGE: Record<Severity, string> = {
  none: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  mild: "bg-sky-50 text-sky-700 ring-sky-200",
  mild_moderate: "bg-amber-50 text-amber-700 ring-amber-200",
  moderate: "bg-orange-50 text-orange-700 ring-orange-200",
  severe: "bg-rose-50 text-rose-700 ring-rose-200",
};

const TIP_ICONS = [HeartPulse, Sparkle, Stethoscope];

/**
 * The questionnaire outcome. Purely presentational so the internal QA console can render the exact
 * production screen from mock data.
 */
export function AssessmentResultView({
  result,
  signedIn,
  saveStatus = "idle",
  onRetake,
}: {
  result: AssessmentResult;
  signedIn: boolean;
  saveStatus?: SaveStatus;
  onRetake: () => void;
}) {
  const { locale, t } = useI18n();
  const r = t.result;
  const accountPath = localizedPath(locale, "/account");
  const afterAuth = `?redirect_url=${encodeURIComponent(accountPath)}`;

  return (
    <div className="animate-fade-up">
      <div className="rounded-[2rem] bg-white px-6 pb-7 pt-8 shadow-card ring-1 ring-line">
        <ScoreGauge score={result.score} label={r.scoreLabel} caption={r.gaugeCaption} />
        <div className="mt-4 flex justify-center">
          <span className={`rounded-full px-3 py-1 text-[12px] font-bold ring-1 ${SEVERITY_BADGE[result.severity]}`}>
            {r.severity[result.severity]}
          </span>
        </div>
      </div>

      {result.needsTreatment ? (
        <div className="mt-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-brand-600">{r.treat.eyebrow}</p>
          <h2 className="mt-3 font-display text-[32px] font-extrabold leading-[1.05] tracking-[-0.045em] text-ink sm:text-[40px]">
            {r.treat.title}
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">{signedIn ? r.treat.signedInBody : r.treat.body}</p>

          {result.safetyFlags.length > 0 && (
            <div className="mt-6 flex gap-3 rounded-2xl bg-amber-50 p-4 text-[14px] text-amber-900 ring-1 ring-amber-200" role="note">
              <Alert className="mt-0.5 size-5 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">{r.safety.title}</p>
                <p className="mt-1 leading-relaxed">
                  {format(r.safety.body, {
                    conditions: formatList(
                      result.safetyFlags.map((flag) => r.safety.conditions[flag]),
                      locale,
                    ),
                  })}
                </p>
              </div>
            </div>
          )}

          {signedIn ? (
            <PillLink href={accountPath} size="lg" className="mt-8 w-full sm:w-auto">
              {r.treat.dashboard}
            </PillLink>
          ) : (
            <>
              <ul className="mt-7 space-y-3">
                {r.treat.perks.map((perk) => (
                  <li key={perk} className="flex items-center gap-3 text-[14px] text-ink-soft">
                    <CheckCircle className="size-5 shrink-0 text-brand-600" />
                    {perk}
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
                <PillLink href={localizedPath(locale, "/sign-up") + afterAuth} size="lg">
                  {r.treat.primary}
                </PillLink>
                <Link
                  href={localizedPath(locale, "/sign-in") + afterAuth}
                  className="text-center text-[14px] font-semibold text-brand-600 underline-offset-4 hover:underline"
                >
                  {r.treat.secondary}
                </Link>
              </div>
            </>
          )}

          <SaveStatusLine status={saveStatus} />
        </div>
      ) : (
        <div className="mt-8">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-emerald-500 text-white shadow-[0_10px_24px_-10px_rgba(16,185,129,0.9)]">
              <CheckCircle className="size-6" />
            </span>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-600">{r.healthy.eyebrow}</p>
          </div>
          <h2 className="mt-4 font-display text-[32px] font-extrabold leading-[1.05] tracking-[-0.045em] text-ink sm:text-[40px]">
            {r.healthy.title}
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">{format(r.healthy.body, { score: result.score })}</p>

          <div className="mt-7 rounded-2xl bg-canvas p-5 ring-1 ring-line">
            <p className="text-[13px] font-bold text-ink">{r.healthy.tipsTitle}</p>
            <ul className="mt-3 space-y-3">
              {r.healthy.tips.map((tip, i) => {
                const Icon = TIP_ICONS[i % TIP_ICONS.length];
                return (
                  <li key={tip} className="flex gap-3 text-[14px] leading-relaxed text-ink-soft">
                    <Icon className="mt-0.5 size-[18px] shrink-0 text-brand-600" />
                    {tip}
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="mt-5 text-[14px] text-muted">{r.healthy.note}</p>

          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
            <PillLink href={localizedPath(locale)} size="lg">
              {r.healthy.home}
            </PillLink>
            <button
              type="button"
              onClick={onRetake}
              className="text-[14px] font-semibold text-brand-600 underline-offset-4 hover:underline"
            >
              {r.healthy.retake}
            </button>
          </div>
        </div>
      )}

      <p className="mt-10 flex items-start gap-2 border-t border-line pt-5 text-[12px] leading-relaxed text-muted">
        <Lock className="mt-0.5 size-3.5 shrink-0" />
        {r.disclaimer}
      </p>
    </div>
  );
}

function SaveStatusLine({ status }: { status: SaveStatus }) {
  const { t } = useI18n();
  if (status === "idle") return null;
  const text = {
    saving: t.result.status.saving,
    saved: t.result.status.saved,
    linked: t.result.status.linked,
    local: t.result.status.local,
  }[status];
  return (
    <p className="mt-5 flex items-center gap-2 text-[12px] font-medium text-muted" aria-live="polite">
      <span
        className={`size-2 rounded-full ${
          status === "saving" ? "bg-amber-400 animate-blink" : status === "local" ? "bg-amber-400" : "bg-emerald-500"
        }`}
      />
      {text}
    </p>
  );
}
