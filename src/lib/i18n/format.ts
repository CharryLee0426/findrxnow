import type { Locale } from "./config";

/** Fills `{name}` placeholders: format("Step {current} of {total}", { current: 1, total: 3 }). */
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}

export function formatDate(timestamp: number, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "es" ? "es-US" : "en-US", { dateStyle: "medium" }).format(timestamp);
}

/** A Stripe amount in minor units: (9900, "usd", "en") -> "$99", (4950, "usd", "en") -> "$49.50". */
export function formatPrice(unitAmount: number, currency: string, locale: Locale): string {
  return new Intl.NumberFormat(locale === "es" ? "es-US" : "en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: unitAmount % 100 === 0 ? 0 : 2,
  }).format(unitAmount / 100);
}

/** "a, b and c" / "a, b y c" */
export function formatList(items: string[], locale: Locale): string {
  return new Intl.ListFormat(locale === "es" ? "es-US" : "en-US", { type: "conjunction" }).format(items);
}
