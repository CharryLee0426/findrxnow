import { esMX } from "@clerk/localizations/es-MX";
import type { NextClerkProviderProps } from "@clerk/nextjs/types";
import type { Locale } from "./i18n/config";
import type { Dictionary } from "./i18n/dictionaries";

type ClerkLocalization = NonNullable<NextClerkProviderProps["localization"]>;

/** Clerk's built-in strings for the locale, with the sign-in/sign-up start screens using the site's own copy. */
export function clerkLocalization(locale: Locale, t: Dictionary): ClerkLocalization {
  const base: ClerkLocalization = locale === "es" ? esMX : {};
  return {
    ...base,
    signIn: {
      ...base.signIn,
      start: { ...base.signIn?.start, title: t.auth.signInTitle, subtitle: t.auth.signInSubtitle },
    },
    signUp: {
      ...base.signUp,
      start: { ...base.signUp?.start, title: t.auth.signUpTitle, subtitle: t.auth.signUpSubtitle },
    },
  };
}
