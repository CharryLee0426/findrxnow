"use client";

import { createContext, use, useMemo, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";

type I18nValue = {
  locale: Locale;
  t: Dictionary;
  /** Set by preview frames (internal console) to switch the preview language instead of navigating. */
  onSwitchLocale?: (locale: Locale) => void;
};

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({
  locale,
  dictionary,
  onSwitchLocale,
  children,
}: {
  locale: Locale;
  dictionary: Dictionary;
  onSwitchLocale?: (locale: Locale) => void;
  children: ReactNode;
}) {
  const value = useMemo(() => ({ locale, t: dictionary, onSwitchLocale }), [locale, dictionary, onSwitchLocale]);
  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useI18n(): I18nValue {
  const value = use(I18nContext);
  if (!value) throw new Error("useI18n must be used inside <I18nProvider>");
  return value;
}
