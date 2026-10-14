import { SignUp } from "@clerk/nextjs";
import type { Metadata } from "next";
import { lang as langParam } from "next/root-params";
import { AuthShell } from "@/components/auth/auth-shell";
import { defaultLocale, isLocale, localizedPath } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { localeAlternates } from "@/lib/i18n/metadata";

async function currentLocale() {
  const lang = await langParam();
  return isLocale(lang) ? lang : defaultLocale;
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await currentLocale();
  return { title: getDictionary(locale).meta.signUp, alternates: localeAlternates(locale, "/sign-up") };
}

export default async function SignUpPage() {
  const locale = await currentLocale();
  return (
    <AuthShell mode="sign-up" t={getDictionary(locale)} locale={locale}>
      <SignUp
        routing="path"
        path={localizedPath(locale, "/sign-up")}
        signInUrl={localizedPath(locale, "/sign-in")}
        fallbackRedirectUrl={localizedPath(locale, "/account")}
      />
    </AuthShell>
  );
}
