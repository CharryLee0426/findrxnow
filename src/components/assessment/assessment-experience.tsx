"use client";

import { useAuth } from "@clerk/nextjs";
import { api } from "@convex/_generated/api";
import { useConvexAuth, useMutation } from "convex/react";
import { useCallback, useState } from "react";
import { useI18n } from "@/components/providers/i18n-provider";
import { scoreAssessment, type AssessmentAnswers, type AssessmentResult } from "@/lib/assessment";
import { createClaimToken, writePendingAssessment } from "@/lib/pending-assessment";
import { QuestionnaireFlow } from "./questionnaire-flow";
import { AssessmentResultView, type SaveStatus } from "./result-view";

const DRAFT_KEY = "vigor.assessmentDraft.v1";

/**
 * Live questionnaire. Signed-in users' results are linked to their account right away. Signed-out
 * results are stored anonymously with a claim token kept in this browser; SessionSync attaches them
 * to the account after sign-up or sign-in.
 */
export function AssessmentExperience() {
  const { locale } = useI18n();
  const { isSignedIn } = useAuth();
  const { isAuthenticated } = useConvexAuth();
  const submit = useMutation(api.assessments.submit);
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [run, setRun] = useState(0);

  const handleComplete = useCallback(
    async (answers: AssessmentAnswers) => {
      const outcome = scoreAssessment(answers);
      setResult(outcome);
      setSaveStatus("saving");
      window.scrollTo({ top: 0, behavior: "smooth" });

      if (isAuthenticated) {
        try {
          await submit({ answers, locale });
          setSaveStatus("linked");
        } catch (error) {
          console.error("Could not save the assessment", error);
          writePendingAssessment({ answers, locale, claimToken: createClaimToken(), saved: false, createdAt: Date.now() });
          setSaveStatus("local");
        }
        return;
      }

      // Keep a claimable copy when the user is expected to create an account (or is mid sign-in).
      const keepPending = outcome.needsTreatment || Boolean(isSignedIn);
      const pending = { answers, locale, claimToken: createClaimToken(), saved: false, createdAt: Date.now() };
      if (keepPending) writePendingAssessment(pending);
      try {
        await submit({ answers, locale, claimToken: pending.claimToken });
        if (keepPending) writePendingAssessment({ ...pending, saved: true });
        setSaveStatus("saved");
      } catch (error) {
        console.error("Could not save the assessment", error);
        setSaveStatus("local");
      }
    },
    [isAuthenticated, isSignedIn, locale, submit],
  );

  const retake = useCallback(() => {
    setResult(null);
    setSaveStatus("idle");
    setRun((value) => value + 1);
    window.scrollTo({ top: 0 });
  }, []);

  if (result) {
    return <AssessmentResultView result={result} signedIn={Boolean(isSignedIn)} saveStatus={saveStatus} onRetake={retake} />;
  }

  return <QuestionnaireFlow key={run} onComplete={handleComplete} persistKey={DRAFT_KEY} showIntro={run === 0} />;
}
