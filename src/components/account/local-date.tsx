"use client";

import { useIsClient } from "@/components/ui/use-is-client";
import type { Locale } from "@/lib/i18n/config";
import { format } from "@/lib/i18n/format";

/**
 * Fills `{date}` in `template` with a date in the visitor's own time zone. The server and hydration render use
 * UTC (so they match), then the browser re-renders in local time — the same day Stripe's receipts show.
 */
export function LocalDate({ timestamp, locale, template }: { timestamp: number; locale: Locale; template: string }) {
  const isClient = useIsClient();
  const date = new Intl.DateTimeFormat(locale === "es" ? "es-US" : "en-US", {
    dateStyle: "medium",
    timeZone: isClient ? undefined : "UTC",
  }).format(timestamp);
  return <>{format(template, { date })}</>;
}
