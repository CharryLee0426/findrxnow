/**
 * What FindRxNow charges and pays out, shared by the dashboard (display) and Convex (Stripe catalog setup).
 *
 * PLACEHOLDER AMOUNTS — set the real prices here, then run `npx convex run stripe:setup` to create new Stripe
 * Prices. Bump the lookup key (…_v2) whenever an amount changes, so the old Price is archived, not edited.
 *
 * Product names are deliberately generic: they appear on receipts, invoices and card statements, so they must
 * never mention a condition or medication (keep health information out of Stripe).
 *
 * Tax codes come from Stripe's canonical list (https://docs.stripe.com/tax/tax-codes); confirm them with your
 * tax advisor before go-live.
 */
export const BILLING = {
  currency: "usd",
  /** Paid at checkout, before the clinician review. */
  visit: {
    lookupKey: "findrxnow_visit_fee_v1",
    amount: 4900,
    productName: "FindRxNow clinician visit",
    taxCode: "txcd_20060027", // Medical Professional Services
  },
  /** Invoiced only after a clinician approves treatment. */
  treatment: {
    lookupKey: "findrxnow_treatment_shipment_v1",
    amount: 9900,
    productName: "FindRxNow treatment shipment",
    taxCode: "txcd_32020001", // Prescription Drugs
  },
  /** Flat fee transferred to the reviewing clinician from the visit payment (separate charges and transfers). */
  clinicianReviewFee: 2500,
} as const;

export type BillingItem = "visit" | "treatment";

/**
 * pending: Checkout started · open: invoice sent · paid · failed: async payment failed ·
 * expired: Checkout abandoned · refunded · void: invoice voided.
 */
export const ORDER_STATUSES = ["pending", "open", "paid", "failed", "expired", "refunded", "void"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export function formatMoney(amount: number, locale: string, currency: string = BILLING.currency) {
  return new Intl.NumberFormat(locale === "es" ? "es-US" : "en-US", { style: "currency", currency: currency.toUpperCase() }).format(
    amount / 100,
  );
}
