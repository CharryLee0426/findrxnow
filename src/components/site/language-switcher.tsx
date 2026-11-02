"use client";

import { useI18n } from "@/components/providers/i18n-provider";
import { useSwitchLocale } from "@/components/providers/use-switch-locale";
import { Globe } from "@/components/ui/icons";
import { localeLabels, locales } from "@/lib/i18n/config";

/**
 * EN / ES toggle. `dark` (default, light surfaces) and `light` (over dark imagery) are used across the app;
 * `quint` is the midnight landing-page variant: 44 px targets, mono labels, --text-2 / --text-1 states.
 */
export function LanguageSwitcher({
  tone = "dark",
  className = "",
}: {
  tone?: "dark" | "light" | "quint";
  className?: string;
}) {
  const { t } = useI18n();
  const { locale, switchLocale, switching } = useSwitchLocale();

  if (tone === "quint") {
    return (
      <div
        role="group"
        aria-label={t.common.language}
        className={`q-mono inline-flex h-11 items-center rounded-pill bg-white/[0.04] pl-3 text-[13px] font-medium tracking-[0.08em] text-text-2 ring-1 ring-inset ring-hairline ${className}`}
      >
        <Globe className="size-4 shrink-0 opacity-80" />
        {locales.map((code) => {
          const active = code === locale;
          return (
            <button
              key={code}
              type="button"
              lang={code}
              title={localeLabels[code].native}
              aria-pressed={active}
              disabled={switching}
              onClick={() => switchLocale(code)}
              className={`relative isolate grid h-11 min-w-11 place-items-center rounded-pill px-3 transition-colors disabled:cursor-wait ${
                active ? "text-text-1" : "text-text-2 hover:text-text-1"
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-1.5 -z-10 rounded-pill bg-white/10 ring-1 ring-inset ring-white/10"
                />
              )}
              {localeLabels[code].short}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label={t.common.language}
      className={`inline-flex items-center rounded-full p-0.5 text-[11px] font-bold tracking-wide transition-colors ${
        tone === "light" ? "bg-white/10 text-white ring-1 ring-white/20" : "bg-canvas text-ink-soft ring-1 ring-line"
      } ${className}`}
    >
      <Globe className="mx-1.5 size-3.5 opacity-70" />
      {locales.map((code) => {
        const active = code === locale;
        return (
          <button
            key={code}
            type="button"
            lang={code}
            title={localeLabels[code].native}
            aria-pressed={active}
            disabled={switching}
            onClick={() => switchLocale(code)}
            className={`rounded-full px-2.5 py-1 transition-colors ${
              active
                ? tone === "light"
                  ? "bg-white text-ink"
                  : "bg-white text-ink shadow-sm ring-1 ring-line"
                : tone === "light"
                  ? "text-white/70 hover:text-white"
                  : "text-muted hover:text-ink"
            }`}
          >
            {localeLabels[code].short}
          </button>
        );
      })}
    </div>
  );
}
