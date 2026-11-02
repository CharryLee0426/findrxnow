"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useI18n } from "@/components/providers/i18n-provider";
import { LanguageSwitcher } from "@/components/site/language-switcher";
import {
  AppleMark,
  Check,
  ChevronDown,
  ClipboardCheck,
  FacebookMark,
  GoogleMark,
  Lock,
  Mail,
  Package,
  Stethoscope,
  XBrandMark,
} from "@/components/ui/icons";
import { QUESTION_STEPS, SHIM_SCALES, type AssessmentAnswers, type HealthCondition, type Severity } from "@/lib/assessment";
import { localizedPath } from "@/lib/i18n/config";
import { format, formatDate } from "@/lib/i18n/format";
import type { StepStatus, TreatmentProgress } from "@/lib/progress";
import { SUPPORT_EMAIL } from "@/lib/site";

export type SignInProvider = "email" | "google" | "apple" | "facebook" | "x";

export type DashboardProfile = {
  fullName: string | null;
  firstName: string | null;
  email: string | null;
  phone: string | null;
  imageUrl: string | null;
  createdAt: number | null;
  providers: SignInProvider[];
  patientId: string;
};

export type DashboardAssessment = {
  score: number;
  severity: Severity;
  submittedAt: number;
  safetyFlags: HealthCondition[];
  answers: AssessmentAnswers;
};

const STEP_ICONS = [ClipboardCheck, Stethoscope, Package];

const PROVIDER_ICONS: Record<SignInProvider, ReactNode> = {
  email: <Mail className="size-4 text-ink-soft" />,
  google: <GoogleMark className="size-4" />,
  apple: <AppleMark className="size-4 text-ink" />,
  facebook: <FacebookMark className="size-4" />,
  x: <XBrandMark className="size-3.5 text-ink" />,
};

/** Presentational account page; the internal console renders it with mock profiles. */
export function DashboardView({
  profile,
  assessment,
  assessmentLoading = false,
  progress,
  onManageAccount,
  onSignOut,
  plan,
  reviewAction,
}: {
  profile: DashboardProfile;
  assessment: DashboardAssessment | null;
  assessmentLoading?: boolean;
  progress: TreatmentProgress;
  onManageAccount?: () => void;
  onSignOut?: () => void;
  /** The server-rendered "Your QUINT plan" card (account page only; the QA console preview omits it). */
  plan?: ReactNode;
  /** Server-rendered action under "Clinician review": start the plan now instead of waiting for the review. */
  reviewAction?: ReactNode;
}) {
  const { t } = useI18n();
  const acc = t.account;
  const greetingName = profile.firstName || profile.fullName;

  return (
    <div>
      <div className="animate-fade-up">
        <h1 className="font-display text-[34px] font-extrabold leading-tight tracking-[-0.045em] text-ink sm:text-[44px]">
          {greetingName ? format(acc.greeting, { name: greetingName }) : acc.greetingFallback}
        </h1>
        <p className="mt-2 text-[15px] text-ink-soft">{acc.subtitle}</p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="space-y-6">
          <ProgressCard
            progress={progress}
            assessment={assessment}
            assessmentLoading={assessmentLoading}
            reviewAction={reviewAction}
          />
          {plan}
        </div>
        <ProfileCard profile={profile} onManageAccount={onManageAccount} onSignOut={onSignOut} />
      </div>
    </div>
  );
}

function ProgressCard({
  progress,
  assessment,
  assessmentLoading,
  reviewAction,
}: {
  progress: TreatmentProgress;
  assessment: DashboardAssessment | null;
  assessmentLoading: boolean;
  reviewAction?: ReactNode;
}) {
  const { t } = useI18n();
  const acc = t.account;
  const completed = progress.filter((status) => status === "complete").length;
  const active = progress.findIndex((status) => status !== "complete");
  const currentStep = active === -1 ? progress.length : active + 1;
  const percent =
    (progress.reduce((sum, status) => sum + (status === "complete" ? 1 : status === "in_progress" ? 0.5 : 0), 0) /
      progress.length) *
    100;

  return (
    <section className="rounded-[2rem] bg-white p-6 shadow-card ring-1 ring-line sm:p-8" aria-labelledby="progress-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="progress-title" className="font-display text-xl font-extrabold tracking-tight text-ink">
          {acc.progressTitle}
        </h2>
        <span className="text-[13px] font-semibold text-muted">
          {format(acc.progressStep, { current: Math.min(currentStep, progress.length), total: progress.length })}
        </span>
      </div>
      <div
        className="mt-4 h-2 overflow-hidden rounded-full bg-canvas ring-1 ring-line"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={progress.length}
        aria-valuenow={completed}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-teal-400 via-brand-500 to-brand-600 transition-[width] duration-700"
          style={{ width: `${percent}%` }}
        />
      </div>

      <ol className="mt-8">
        {acc.steps.map((step, i) => {
          const status = progress[i];
          const Icon = STEP_ICONS[i];
          const last = i === acc.steps.length - 1;
          return (
            <li key={step.title} className="relative flex gap-4 pb-8 last:pb-0 sm:gap-5">
              {!last && (
                <span
                  className={`absolute bottom-0 left-[19px] top-10 w-0.5 rounded-full sm:left-[23px] sm:top-12 ${
                    status === "complete" ? "bg-emerald-400" : "bg-line"
                  }`}
                  aria-hidden="true"
                />
              )}
              <StepMarker status={status} index={i} />
              <div className="min-w-0 flex-1 pt-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <h3 className={`font-display text-lg font-bold tracking-tight ${status === "not_started" ? "text-muted" : "text-ink"}`}>
                    <Icon className="mr-2 inline size-[18px] -translate-y-px align-middle opacity-60" />
                    {step.title}
                  </h3>
                  <StatusChip status={status} />
                </div>
                <p className={`mt-2 text-[14px] leading-relaxed ${status === "not_started" ? "text-muted" : "text-ink-soft"}`}>
                  {step.body}
                </p>
                {i === 0 && <AssessmentDetails assessment={assessment} loading={assessmentLoading} />}
                {i === 1 && status === "in_progress" && <ReviewTimeline />}
                {i === 1 && reviewAction}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function StepMarker({ status, index }: { status: StepStatus; index: number }) {
  const size = "size-10 sm:size-12";
  if (status === "complete") {
    return (
      <span
        className={`relative z-10 grid shrink-0 place-items-center rounded-2xl bg-emerald-500 text-white shadow-[0_10px_24px_-12px_rgba(16,185,129,0.9)] ${size}`}
      >
        <Check className="size-5" strokeWidth={3} />
      </span>
    );
  }
  if (status === "in_progress") {
    return (
      <span className={`relative z-10 grid shrink-0 place-items-center ${size}`}>
        <span className="absolute inset-0 rounded-2xl bg-brand-400/40 animate-pulse-ring" />
        <span
          className={`relative grid place-items-center rounded-2xl bg-brand-600 font-display text-base font-extrabold text-white shadow-glow ${size}`}
        >
          {index + 1}
        </span>
      </span>
    );
  }
  return (
    <span className={`relative z-10 grid shrink-0 place-items-center rounded-2xl bg-canvas text-muted ring-1 ring-line ${size}`}>
      <Lock className="size-4" />
    </span>
  );
}

function StatusChip({ status }: { status: StepStatus }) {
  const { t } = useI18n();
  const styles: Record<StepStatus, string> = {
    complete: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    in_progress: "bg-brand-50 text-brand-700 ring-brand-200",
    not_started: "bg-canvas text-muted ring-line",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${styles[status]}`}>
      {status === "in_progress" && <span className="size-1.5 rounded-full bg-brand-500 animate-blink" />}
      {t.account.status[status]}
    </span>
  );
}

function AssessmentDetails({ assessment, loading }: { assessment: DashboardAssessment | null; loading: boolean }) {
  const { locale, t } = useI18n();
  const [open, setOpen] = useState(false);

  if (loading) return <div className="mt-4 h-12 animate-pulse rounded-2xl bg-canvas" />;

  if (!assessment) {
    return (
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-canvas px-4 py-3 text-[13px] text-muted ring-1 ring-line">
        {t.account.noAssessment}
        <Link href={localizedPath(locale, "/get-started")} className="font-semibold text-brand-600 hover:underline">
          {t.account.takeAssessment}
        </Link>
      </div>
    );
  }

  const a = t.assessment;
  const answerLabel = (step: (typeof QUESTION_STEPS)[number]) => {
    if (step === "age") return a.ageOptions[assessment.answers.age];
    if (step === "conditions") {
      const conditions = assessment.answers.conditions;
      return conditions.length ? conditions.map((c) => a.conditionOptions[c].label).join(" · ") : a.conditionOptions.none.label;
    }
    return a.scales[SHIM_SCALES[step]][assessment.answers[step] - 1];
  };

  return (
    <div className="mt-4 rounded-2xl bg-canvas ring-1 ring-line">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-4 py-3 text-left"
      >
        <span className="min-w-48 flex-1 text-[13px] font-medium text-ink">
          {format(t.account.assessmentSummary, {
            date: formatDate(assessment.submittedAt, locale),
            score: assessment.score,
            severity: t.result.severity[assessment.severity],
          })}
        </span>
        <span className="flex shrink-0 items-center gap-1 text-[12px] font-semibold text-brand-600">
          {open ? t.account.hideAnswers : t.account.viewAnswers}
          <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </span>
      </button>
      {open && (
        <dl className="space-y-3 border-t border-line px-4 py-4">
          {QUESTION_STEPS.map((step) => (
            <div key={step}>
              <dt className="text-[12px] text-muted">{a.questions[step].title}</dt>
              <dd className="mt-0.5 text-[13px] font-semibold text-ink">{answerLabel(step)}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

function ReviewTimeline() {
  const { t } = useI18n();
  return (
    <ol className="mt-4 space-y-2.5 rounded-2xl bg-brand-50/60 p-4 ring-1 ring-brand-100">
      {t.account.reviewTimeline.map((item, i, all) => {
        const current = i === all.length - 1;
        return (
          <li key={item} className="flex items-center gap-3 text-[13px]">
            <span
              className={`grid size-5 place-items-center rounded-full ${current ? "bg-white ring-2 ring-brand-500" : "bg-brand-600 text-white"}`}
            >
              {current ? <span className="size-1.5 rounded-full bg-brand-500 animate-blink" /> : <Check className="size-3" strokeWidth={3} />}
            </span>
            <span className={current ? "font-semibold text-brand-800" : "text-ink-soft"}>{item}</span>
          </li>
        );
      })}
    </ol>
  );
}

function ProfileCard({
  profile,
  onManageAccount,
  onSignOut,
}: {
  profile: DashboardProfile;
  onManageAccount?: () => void;
  onSignOut?: () => void;
}) {
  const { locale, t } = useI18n();
  const acc = t.account;
  const initials =
    (profile.fullName || profile.email || "?")
      .split(/[\s@.]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?";

  const rows: Array<{ label: string; value: ReactNode }> = [
    { label: acc.fields.name, value: profile.fullName || <Missing /> },
    { label: acc.fields.email, value: profile.email || <Missing /> },
    { label: acc.fields.phone, value: profile.phone || <Missing /> },
    {
      label: acc.fields.signInMethods,
      value: (
        <span className="flex flex-wrap gap-1.5">
          {profile.providers.map((provider) => (
            <span
              key={provider}
              className="inline-flex items-center gap-1.5 rounded-full bg-canvas px-2.5 py-1 text-[12px] font-semibold text-ink ring-1 ring-line"
            >
              {PROVIDER_ICONS[provider]}
              {acc.providers[provider]}
            </span>
          ))}
        </span>
      ),
    },
    { label: acc.fields.memberSince, value: profile.createdAt ? formatDate(profile.createdAt, locale) : <Missing /> },
    { label: acc.fields.language, value: <LanguageSwitcher /> },
    {
      label: acc.fields.patientId,
      value: <span className="font-mono text-[12px] text-ink-soft">{profile.patientId.replace(/^user_/, "").slice(0, 12).toUpperCase()}</span>,
    },
  ];

  return (
    <aside className="space-y-6">
      <section className="rounded-[2rem] bg-white p-6 shadow-card ring-1 ring-line sm:p-7" aria-labelledby="profile-title">
        <h2 id="profile-title" className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted">
          {acc.profileTitle}
        </h2>
        <div className="mt-5 flex items-center gap-4">
          {profile.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.imageUrl} alt="" className="size-14 rounded-2xl object-cover ring-1 ring-line" />
          ) : (
            <span className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-400 to-brand-700 font-display text-lg font-extrabold text-white">
              {initials}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-bold tracking-tight text-ink">{profile.fullName || profile.email}</p>
            {profile.fullName && profile.email && <p className="truncate text-[13px] text-muted">{profile.email}</p>}
          </div>
        </div>
        <dl className="mt-6 divide-y divide-line">
          {rows.map((row) => (
            <div key={row.label} className="flex flex-col gap-1.5 py-3.5 first:pt-0 last:pb-0">
              <dt className="text-[12px] font-medium text-muted">{row.label}</dt>
              <dd className="text-[14px] font-medium text-ink">{row.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onManageAccount}
            className="flex h-10 flex-1 items-center justify-center rounded-full bg-ink text-[13px] font-semibold text-white transition-colors hover:bg-ink/85"
          >
            {acc.manage}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="flex h-10 flex-1 items-center justify-center rounded-full text-[13px] font-semibold text-ink ring-1 ring-line transition-colors hover:bg-canvas"
          >
            {acc.signOut}
          </button>
        </div>
      </section>

      <section className="rounded-[2rem] bg-navy-950 p-6 text-white shadow-card sm:p-7">
        <p className="font-display text-lg font-bold">{acc.helpTitle}</p>
        <p className="mt-1 text-[13px] text-white/65">{acc.helpBody}</p>
        {SUPPORT_EMAIL && (
          <div className="mt-4 text-[13px]">
            <p className="text-white/65">{acc.helpEmail}</p>
            <a href={`mailto:${SUPPORT_EMAIL}`} className="mt-1.5 flex items-center gap-2 text-white/85 hover:text-white">
              <Mail className="size-4" />
              {SUPPORT_EMAIL}
            </a>
          </div>
        )}
      </section>
    </aside>
  );
}

function Missing() {
  const { t } = useI18n();
  return <span className="font-normal text-muted">{t.account.notProvided}</span>;
}
