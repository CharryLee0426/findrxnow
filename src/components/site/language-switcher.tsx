"use client";

import { useI18n } from "@/components/providers/i18n-provider";
import { useSwitchLocale } from "@/components/providers/use-switch-locale";
import { Globe } from "@/components/ui/icons";
import { localeLabels, locales } from "@/lib/i18n/config";

export function LanguageSwitcher({ tone = "dark", className = "" }: { tone?: "dark" | "light"; className?: string }) {
  const { t } = useI18n();
  const { locale, switchLocale, switching } = useSwitchLocale();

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
