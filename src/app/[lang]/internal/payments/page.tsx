import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaymentsConsole } from "@/components/internal/payments-console";
import { internalToolsEnabled } from "@/lib/internal-preview";

export const metadata: Metadata = { title: "Payments console · FindRxNow", robots: { index: false, follow: false } };

/** Staff-only: clinician payouts (Stripe Connect) and treatment invoices. Also gated by ADMIN_EMAILS in Convex. */
export default function InternalPaymentsPage() {
  if (!internalToolsEnabled()) notFound();
  return <PaymentsConsole />;
}
