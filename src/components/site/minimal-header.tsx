import Link from "next/link";
import type { ReactNode } from "react";
import { Lock, XMark } from "@/components/ui/icons";
import { localizedPath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { LanguageSwitcher } from "./language-switcher";
import { Logo } from "./logo";

/** Slim header for focused flows (questionnaire, auth): logo, trust cue, language, exit. */
export function MinimalHeader({
  t,
  locale,
  width = "max-w-2xl",
  children,
}: {
  t: Dictionary;
  locale: Locale;
  width?: string;
  children?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur-xl">
      <div className={`mx-auto flex h-16 items-center justify-between gap-3 px-5 ${width}`}>
        <Logo locale={locale} />
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden items-center gap-1.5 text-[12px] font-semibold text-muted sm:flex">
            <Lock className="size-3.5" />
            {t.common.secure}
          </span>
          <LanguageSwitcher />
          {children ?? (
            <Link
              href={localizedPath(locale)}
              aria-label={t.common.exit}
              title={t.common.exit}
              className="grid size-9 place-items-center rounded-full text-muted ring-1 ring-line transition-colors hover:text-ink"
            >
              <XMark className="size-4" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
