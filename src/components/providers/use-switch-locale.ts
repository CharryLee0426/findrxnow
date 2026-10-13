"use client";

import { api } from "@convex/_generated/api";
import { useConvexAuth, useMutation } from "convex/react";
import { useCallback, useState } from "react";
import { switchLocaleInPath, type Locale } from "@/lib/i18n/config";
import { rememberLocale } from "@/lib/i18n/preference";
import { useI18n } from "./i18n-provider";

/**
 * Switches the UI language: remembers the choice in a cookie, saves it on the account when signed in,
 * then reloads the same page under the other locale (the root layout owns <html lang>).
 */
export function useSwitchLocale() {
  const { locale, onSwitchLocale } = useI18n();
  const { isAuthenticated } = useConvexAuth();
  const saveLocale = useMutation(api.users.setLocale);
  const [switching, setSwitching] = useState(false);

  const switchLocale = useCallback(
    async (next: Locale) => {
      if (next === locale) return;
      if (onSwitchLocale) {
        onSwitchLocale(next);
        return;
      }
      setSwitching(true);
      rememberLocale(next);
      if (isAuthenticated) {
        try {
          await saveLocale({ locale: next });
        } catch (error) {
          console.error("Could not save language preference", error);
        }
      }
      const { pathname, search, hash } = window.location;
      window.location.assign(switchLocaleInPath(pathname, next) + search + hash);
    },
    [isAuthenticated, locale, onSwitchLocale, saveLocale],
  );

  return { locale, switchLocale, switching };
}
