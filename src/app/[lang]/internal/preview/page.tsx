import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PreviewRenderer } from "@/components/internal/preview-renderer";
import { internalToolsEnabled } from "@/lib/internal-preview";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function InternalPreviewPage() {
  if (!internalToolsEnabled()) notFound();
  return (
    <Suspense fallback={null}>
      <PreviewRenderer />
    </Suspense>
  );
}
