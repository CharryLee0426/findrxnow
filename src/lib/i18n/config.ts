export const locales = ["en", "es"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

/** Explicit language choice made through the language switcher. Takes precedence over Accept-Language. */
export const LOCALE_COOKIE = "NEXT_LOCALE";

export const localeLabels: Record<Locale, { short: string; native: string }> = {
  en: { short: "EN", native: "English" },
  es: { short: "ES", native: "Español" },
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

/**
 * Picks the best supported locale from an Accept-Language header,
 * honouring q-values ("es-MX,es;q=0.9,en;q=0.8" -> "es").
 */
export function negotiateLocale(acceptLanguage: string | null | undefined): Locale {
  if (!acceptLanguage) return defaultLocale;

  const ranked = acceptLanguage
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      const quality = q ? Number.parseFloat(q.trim().slice(2)) : 1;
      return { tag: tag.toLowerCase(), quality: Number.isNaN(quality) ? 0 : quality, index };
    })
    .filter((entry) => entry.tag && entry.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index);

  for (const { tag } of ranked) {
    const base = tag.split("-")[0];
    if (isLocale(base)) return base;
  }
  return defaultLocale;
}

/**
 * Public URL of a page in a locale. English lives at the root, other locales under their prefix:
 * ("en", "/get-started") -> "/get-started", ("es", "/get-started") -> "/es/get-started", ("es", "/#science") -> "/es#science".
 */
export function localizedPath(locale: Locale, path = "/"): string {
  if (locale === defaultLocale) return path;
  const prefix = `/${locale}`;
  return path === "/" || path.startsWith("/#") || path.startsWith("/?") ? prefix + path.slice(1) : prefix + path;
}

/** Removes a leading locale segment: "/es/account" -> "/account", "/es" -> "/", "/account" -> "/account". */
export function stripLocale(pathname: string): string {
  const [, first, ...rest] = pathname.split("/");
  return isLocale(first) ? `/${rest.join("/")}` : pathname || "/";
}

/** The same page in another locale: ("/es/account", "en") -> "/account", ("/account", "es") -> "/es/account". */
export function switchLocaleInPath(pathname: string, locale: Locale): string {
  return localizedPath(locale, stripLocale(pathname));
}
