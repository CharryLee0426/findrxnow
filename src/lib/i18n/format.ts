import type { Locale } from "./config";

/** Fills `{name}` placeholders: format("Step {current} of {total}", { current: 1, total: 3 }). */
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}

export function formatDate(timestamp: number, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "es" ? "es-US" : "en-US", { dateStyle: "medium" }).format(timestamp);
}

/** "a, b and c" / "a, b y c" */
export function formatList(items: string[], locale: Locale): string {
  return new Intl.ListFormat(locale === "es" ? "es-US" : "en-US", { type: "conjunction" }).format(items);
}
