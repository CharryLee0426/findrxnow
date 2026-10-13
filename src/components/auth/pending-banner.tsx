"use client";

import { useI18n } from "@/components/providers/i18n-provider";
import { ClipboardCheck } from "@/components/ui/icons";
import { usePendingAssessment } from "@/lib/pending-assessment";

/** Tells the user their questionnaire will be attached to the account they're about to use. */
export function PendingAssessmentBanner({ mode }: { mode: "sign-in" | "sign-up" }) {
  const { t } = useI18n();
  const pending = usePendingAssessment();

  if (!pending) return null;
  return (
    <div className="mb-6 flex items-center gap-3 rounded-2xl bg-brand-50 px-4 py-3 text-[13px] font-medium text-brand-800 ring-1 ring-brand-200">
      <ClipboardCheck className="size-5 shrink-0 text-brand-600" />
      {mode === "sign-up" ? t.auth.pendingSignUp : t.auth.pendingSignIn}
    </div>
  );
}
