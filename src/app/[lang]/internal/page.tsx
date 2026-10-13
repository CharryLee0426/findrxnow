import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { lang as langParam } from "next/root-params";
import { InternalConsole } from "@/components/internal/internal-console";
import { defaultLocale, isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { internalToolsEnabled } from "@/lib/internal-preview";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await langParam();
  return {
    title: getDictionary(isLocale(lang) ? lang : defaultLocale).meta.internal,
    robots: { index: false, follow: false },
  };
}

export default function InternalPage() {
  if (!internalToolsEnabled()) notFound();
  return <InternalConsole />;
}
