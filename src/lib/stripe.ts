import "server-only";
import Stripe from "stripe";

/*
 * Stripe, server side only. Configured from STRIPE_SECRET_KEY; when it is missing (e.g. a preview deployment
 * without payment env vars) every helper reports "not configured" instead of throwing, so the site still builds
 * and renders.
 *
 * The QUINT price is found by lookup key (STRIPE_PRICE_LOOKUP_KEY, default "quint_monthly"), so changing the
 * amount in Stripe — a new price carrying the same lookup key — needs no redeploy and no price-ID env var.
 */

const PRICE_LOOKUP_KEY = process.env.STRIPE_PRICE_LOOKUP_KEY?.trim() || "quint_monthly";
const CACHE_MS = 10 * 60 * 1000;
const MISS_CACHE_MS = 30 * 1000;

let client: Stripe | null | undefined;

export function getStripe(): Stripe | null {
  if (client === undefined) {
    const key = process.env.STRIPE_SECRET_KEY?.trim();
    client = key ? new Stripe(key, { maxNetworkRetries: 2, appInfo: { name: "FindRxNow" } }) : null;
  }
  return client;
}

/** True when the configured key (secret or restricted) is a test-mode key; shows the test-card hint. */
export function isStripeTestMode(): boolean {
  return /^(sk|rk)_test_/.test(process.env.STRIPE_SECRET_KEY?.trim() ?? "");
}

/** "test" or "live": customer ids are stored per mode so test and live deployments never overwrite each other. */
export function stripeMode(): "test" | "live" {
  return isStripeTestMode() ? "test" : "live";
}

/** True for Stripe's "No such …" error, the only error that means a stored id really doesn't exist. */
export function isMissingResource(error: unknown): boolean {
  return (error as { code?: string } | null)?.code === "resource_missing";
}

export type QuintPrice = { id: string; unitAmount: number; currency: string; interval: Stripe.Price.Recurring.Interval };

let priceCache: { value: QuintPrice | null; at: number } | undefined;

/** The active recurring QUINT price, or null when Stripe isn't configured or no price carries the lookup key. */
export async function getQuintPrice(): Promise<QuintPrice | null> {
  const stripe = getStripe();
  if (!stripe) return null;
  if (priceCache && Date.now() - priceCache.at < (priceCache.value ? CACHE_MS : MISS_CACHE_MS)) return priceCache.value;

  const { data } = await stripe.prices.list({ lookup_keys: [PRICE_LOOKUP_KEY], active: true, limit: 1 });
  const price = data[0];
  const value =
    price && price.unit_amount !== null && price.recurring
      ? { id: price.id, unitAmount: price.unit_amount, currency: price.currency, interval: price.recurring.interval }
      : null;
  priceCache = { value, at: Date.now() };
  return value;
}

let portalCache: { id: string; at: number } | undefined;

/**
 * Billing-portal configuration to open sessions with: the account's default one, otherwise any active one,
 * otherwise one created here (cancel at period end, update card and addresses, invoice history). Cached for
 * 10 minutes; `fresh` skips the cache (used to retry after a failed portal session).
 */
export async function getPortalConfigurationId(stripe: Stripe, fresh = false): Promise<string> {
  if (!fresh && portalCache && Date.now() - portalCache.at < CACHE_MS) return portalCache.id;
  const defaults = await stripe.billingPortal.configurations.list({ is_default: true, active: true, limit: 1 });
  const existing = defaults.data[0] ?? (await stripe.billingPortal.configurations.list({ active: true, limit: 1 })).data[0];
  const id =
    existing?.id ??
    (
      await stripe.billingPortal.configurations.create({
        business_profile: { headline: "QUINT by FindRxNow" },
        features: {
          invoice_history: { enabled: true },
          payment_method_update: { enabled: true },
          subscription_cancel: { enabled: true, mode: "at_period_end" },
          customer_update: { enabled: true, allowed_updates: ["email", "address", "shipping"] },
        },
      })
    ).id;
  portalCache = { id, at: Date.now() };
  return id;
}

/** Subscription states that count as "has a plan": checkout must not start a second one. */
export const CURRENT_SUBSCRIPTION_STATUSES: ReadonlySet<Stripe.Subscription.Status> = new Set([
  "active",
  "trialing",
  "past_due",
  "unpaid",
  "incomplete",
  "paused",
]);
