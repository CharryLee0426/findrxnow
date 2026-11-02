import { UserButton } from "@clerk/nextjs";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { lang as langParam } from "next/root-params";
import { AccountDashboard } from "@/components/account/account-dashboard";
import { PlanCard, PlanCardSkeleton, PlanQuickAction } from "@/components/account/plan-card";
import { LanguageSwitcher } from "@/components/site/language-switcher";
import { Logo } from "@/components/site/logo";
import { defaultLocale, isLocale, localizedPath } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await langParam();
  return { title: getDictionary(isLocale(lang) ? lang : defaultLocale).meta.account, robots: { index: false } };
}

export default async function AccountPage({ params, searchParams }: PageProps<"/[lang]/account">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <div className="min-h-[100svh] bg-canvas">
      <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Logo locale={lang} />
          <div className="flex items-center gap-3">
            <Link
              href={localizedPath(lang, "/get-started")}
              className="hidden h-9 items-center whitespace-nowrap rounded-full px-4 text-[12px] font-semibold text-ink ring-1 ring-line transition-colors hover:bg-canvas sm:inline-flex"
            >
              {t.account.takeAssessment}
            </Link>
            <LanguageSwitcher />
            <UserButton />
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-8 sm:pt-14">
        <AccountDashboard
          plan={
            <Suspense fallback={<PlanCardSkeleton />}>
              <PlanCard t={t} locale={lang} searchParams={searchParams} />
            </Suspense>
          }
          reviewAction={
            <Suspense fallback={null}>
              <PlanQuickAction t={t} locale={lang} />
            </Suspense>
          }
        />
      </main>
    </div>
  );
}
