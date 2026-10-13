import { SignIn } from "@clerk/nextjs";
import type { Metadata } from "next";
import { lang as langParam } from "next/root-params";
import { AuthShell } from "@/components/auth/auth-shell";
import { defaultLocale, isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

async function currentLocale() {
  const lang = await langParam();
  return isLocale(lang) ? lang : defaultLocale;
}

export async function generateMetadata(): Promise<Metadata> {
  return { title: getDictionary(await currentLocale()).meta.signIn };
}

export default async function SignInPage() {
  const locale = await currentLocale();
  return (
    <AuthShell mode="sign-in" t={getDictionary(locale)} locale={locale}>
      <SignIn
        routing="path"
        path={`/${locale}/sign-in`}
        signUpUrl={`/${locale}/sign-up`}
        fallbackRedirectUrl={`/${locale}/account`}
      />
    </AuthShell>
  );
}
