import { SignUp } from "@clerk/nextjs";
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
  return { title: getDictionary(await currentLocale()).meta.signUp };
}

export default async function SignUpPage() {
  const locale = await currentLocale();
  return (
    <AuthShell mode="sign-up" t={getDictionary(locale)} locale={locale}>
      <SignUp
        routing="path"
        path={`/${locale}/sign-up`}
        signInUrl={`/${locale}/sign-in`}
        fallbackRedirectUrl={`/${locale}/account`}
      />
    </AuthShell>
  );
}
