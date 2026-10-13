"use client";

import { api } from "@convex/_generated/api";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useCallback, useEffect, useRef } from "react";
import { switchLocaleInPath } from "@/lib/i18n/config";
import { rememberLocale } from "@/lib/i18n/preference";
import {
  clearPendingAssessment,
  PENDING_ASSESSMENT_EVENT,
  readPendingAssessment,
} from "@/lib/pending-assessment";
import { useI18n } from "./i18n-provider";

/**
 * Runs on every page once Convex has a verified Clerk identity:
 * 1. attaches a questionnaire finished while signed out to the account;
 * 2. switches to the language saved on the account, so the user's own choice follows them across devices.
 */
export function SessionSync() {
  const { isAuthenticated } = useConvexAuth();
  const { locale } = useI18n();
  const ensureUser = useMutation(api.users.ensure);
  const claim = useMutation(api.assessments.claim);
  const submit = useMutation(api.assessments.submit);
  const me = useQuery(api.users.me, isAuthenticated ? {} : "skip");

  const syncing = useRef(false);
  const userEnsured = useRef(false);
  const localeChecked = useRef(false);

  const attachPendingAssessment = useCallback(async () => {
    if (syncing.current) return;
    syncing.current = true;
    try {
      if (!userEnsured.current) {
        await ensureUser();
        userEnsured.current = true;
      }
      const pending = readPendingAssessment();
      if (!pending) return;
      if (pending.saved) {
        await claim({ claimToken: pending.claimToken });
      } else {
        await submit({ answers: pending.answers, locale: pending.locale });
      }
      clearPendingAssessment();
    } catch (error) {
      console.error("Could not attach the assessment to this account", error);
    } finally {
      syncing.current = false;
    }
  }, [ensureUser, claim, submit]);

  useEffect(() => {
    if (!isAuthenticated) {
      userEnsured.current = false;
      return;
    }
    void attachPendingAssessment();
    const onPending = () => {
      if (readPendingAssessment()?.saved) void attachPendingAssessment();
    };
    window.addEventListener(PENDING_ASSESSMENT_EVENT, onPending);
    return () => window.removeEventListener(PENDING_ASSESSMENT_EVENT, onPending);
  }, [isAuthenticated, attachPendingAssessment]);

  useEffect(() => {
    if (!isAuthenticated) {
      localeChecked.current = false;
      return;
    }
    if (me === undefined || localeChecked.current) return;
    localeChecked.current = true;

    // Internal QA previews deliberately render either language.
    const saved = me?.locale;
    const { pathname, search, hash } = window.location;
    if (saved && saved !== locale && !pathname.includes("/internal")) {
      rememberLocale(saved);
      window.location.replace(switchLocaleInPath(pathname, saved) + search + hash);
    }
  }, [isAuthenticated, me, locale]);

  return null;
}
