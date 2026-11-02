import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { Inter, Manrope } from "next/font/google";
import { notFound } from "next/navigation";
import { lang as langParam } from "next/root-params";
import { ConvexClientProvider } from "@/components/providers/convex-client-provider";
import { I18nProvider } from "@/components/providers/i18n-provider";
import { SessionSync } from "@/components/providers/session-sync";
import { SupportChat } from "@/components/support/support-chat";
import { clerkAppearance } from "@/lib/clerk-appearance";
import { clerkLocalization } from "@/lib/clerk-localization";
import { defaultLocale, isLocale, localizedPath, locales } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { SITE_NAME } from "@/lib/site";
import { supportAgentEnabled } from "@/lib/support-agent/config";
import "../globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

export async function generateMetadata(): Promise<Metadata> {
  const lang = await langParam();
  const t = getDictionary(isLocale(lang) ? lang : defaultLocale);
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: t.meta.title, template: `%s · ${SITE_NAME}` },
    description: t.meta.description,
    // Nothing is indexed until the site goes live with verified product details.
    robots: process.env.ALLOW_INDEXING === "true" ? undefined : { index: false, follow: false },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <html lang={lang} data-scroll-behavior="smooth" className={`${inter.variable} ${manrope.variable}`}>
      <body>
        <ClerkProvider
          appearance={clerkAppearance}
          localization={clerkLocalization(lang, t)}
          signInUrl={localizedPath(lang, "/sign-in")}
          signUpUrl={localizedPath(lang, "/sign-up")}
          signInFallbackRedirectUrl={localizedPath(lang, "/account")}
          signUpFallbackRedirectUrl={localizedPath(lang, "/account")}
          afterSignOutUrl={localizedPath(lang)}
        >
          <ConvexClientProvider>
            <I18nProvider locale={lang} dictionary={t}>
              <SessionSync />
              {children}
              {supportAgentEnabled() && <SupportChat />}
            </I18nProvider>
          </ConvexClientProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
