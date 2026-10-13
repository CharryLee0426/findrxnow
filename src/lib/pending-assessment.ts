import { useMemo, useSyncExternalStore } from "react";
import type { AssessmentAnswers } from "./assessment";
import type { Locale } from "./i18n/config";

/**
 * A questionnaire finished while signed out. It is kept in this browser until the user signs up or
 * signs in, then attached to their account (claimed if it reached Convex, otherwise submitted).
 */
export type PendingAssessment = {
  answers: AssessmentAnswers;
  locale: Locale;
  claimToken: string;
  /** True once Convex stored the anonymous submission and it can be claimed with `claimToken`. */
  saved: boolean;
  createdAt: number;
};

const STORAGE_KEY = "vigor.pendingAssessment.v1";
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export const PENDING_ASSESSMENT_EVENT = "vigor:pending-assessment";

function parse(raw: string | null): PendingAssessment | null {
  if (!raw) return null;
  try {
    const pending = JSON.parse(raw) as PendingAssessment;
    if (!pending.claimToken || Date.now() - pending.createdAt > MAX_AGE_MS) return null;
    return pending;
  } catch {
    return null;
  }
}

function notify() {
  window.dispatchEvent(new Event(PENDING_ASSESSMENT_EVENT));
}

export function readPendingAssessment(): PendingAssessment | null {
  if (typeof window === "undefined") return null;
  return parse(window.localStorage.getItem(STORAGE_KEY));
}

export function writePendingAssessment(pending: PendingAssessment) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pending));
  notify();
}

export function clearPendingAssessment() {
  window.localStorage.removeItem(STORAGE_KEY);
  notify();
}

export function createClaimToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function subscribe(onChange: () => void) {
  window.addEventListener(PENDING_ASSESSMENT_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(PENDING_ASSESSMENT_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Live view of the pending assessment in this browser; null during server rendering. */
export function usePendingAssessment(): PendingAssessment | null {
  const raw = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(STORAGE_KEY),
    () => null,
  );
  return useMemo(() => parse(raw), [raw]);
}
