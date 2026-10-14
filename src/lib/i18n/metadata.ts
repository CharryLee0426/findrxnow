import type { Metadata } from "next";
import { defaultLocale, localizedPath, locales, type Locale } from "./config";

/** Canonical URL plus hreflang links for a page that exists in every locale. */
export function localeAlternates(locale: Locale, path: string): Metadata["alternates"] {
  const languages: Record<string, string> = Object.fromEntries(locales.map((code) => [code, localizedPath(code, path)]));
  languages["x-default"] = localizedPath(defaultLocale, path);
  return { canonical: localizedPath(locale, path), languages };
}
