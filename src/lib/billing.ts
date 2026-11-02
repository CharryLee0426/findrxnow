import "server-only";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { api } from "@convex/_generated/api";
import { fetchQuery } from "convex/nextjs";
import { cache } from "react";
import type { HealthCondition } from "@/lib/assessment";
import type Stripe from "stripe";
import { CURRENT_SUBSCRIPTION_STATUSES, getStripe, isMissingResource, stripeMode } from "./stripe";

/*
 * Billing state for the signed-in patient. Stripe is the source of truth for the plan; the only thing stored on
 * our side is the Stripe customer id, in the Clerk user's private metadata (never sent to the browser), keyed by
 * Stripe mode so a test and a live deployment sharing a Clerk instance can't overwrite each other's ids.
 */

export type Eligibility =
  | { eligible: true; assessmentId: string; safetyFlags: HealthCondition[] }
  | { eligible: false; reason: "no-assessment" | "not-needed" };

/**
 * Whether the patient may start a plan, decided on the server from their latest assessment: it must exist and
 * suggest treatment. Safety flags (nitrates, recent heart event, very low blood pressure) don't block the plan —
 * the patient may start it without waiting for the clinician review — but they are returned so the page can say
 * a provider must confirm QUINT is safe first, and they are recorded on the Stripe subscription for the team.
 */
export async function getEligibility(): Promise<Eligibility> {
  const { getToken } = await auth();
  // Clerk session tokens carry aud "convex" on this instance, so the default token authenticates with Convex.
  const token = (await getToken()) ?? undefined;
  const assessment = token ? await fetchQuery(api.assessments.latestForMe, {}, { token }) : null;
  if (!assessment) return { eligible: false, reason: "no-assessment" };
  if (!assessment.needsTreatment) return { eligible: false, reason: "not-needed" };
  return { eligible: true, assessmentId: assessment._id, safetyFlags: assessment.safetyFlags };
}

const metadataKey = () => (stripeMode() === "live" ? "stripeCustomerIdLive" : "stripeCustomerIdTest");

function storedCustomerId(metadata: Record<string, unknown> | undefined): string | null {
  const value = metadata?.[metadataKey()];
  return typeof value === "string" && value.startsWith("cus_") ? value : null;
}

/**
 * The patient's Stripe customer id if one was created before and still exists. Only Stripe's "no such
 * customer" counts as missing; any other error (network, rate limit, outage) is thrown, so a temporary failure
 * can never make the app forget a paying customer and create a second one.
 */
export async function findCustomerId(stripe: Stripe, userId: string): Promise<string | null> {
  const user = await (await clerkClient()).users.getUser(userId);
  const customerId = storedCustomerId(user.privateMetadata);
  if (!customerId) return null;
  const customer = await stripe.customers.retrieve(customerId).catch((error: unknown) => {
    if (isMissingResource(error)) return null;
    throw error;
  });
  return customer && !customer.deleted ? customer.id : null;
}

/** Returns the patient's Stripe customer, creating it (and remembering it on the Clerk user) the first time. */
export async function getOrCreateCustomerId(stripe: Stripe, userId: string): Promise<string> {
  const clerk = await clerkClient();
  const user = await clerk.users.getUser(userId);
  const stored = storedCustomerId(user.privateMetadata);
  if (stored) {
    const existing = await findCustomerId(stripe, userId);
    if (existing) return existing;
  }

  const email = user.primaryEmailAddress?.emailAddress ?? user.emailAddresses[0]?.emailAddress;
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ") || undefined;
  // Idempotent per user (and per replaced id), so two simultaneous first checkouts get the same customer back.
  const customer = await stripe.customers.create(
    { email, name, metadata: { clerkUserId: userId, app: "findrxnow" } },
    { idempotencyKey: `findrxnow-customer-${stripeMode()}-${userId}-${stored ?? "new"}` },
  );
  await clerk.users.updateUserMetadata(userId, { privateMetadata: { [metadataKey()]: customer.id } });
  return customer.id;
}

export type PlanSubscription = {
  status: Stripe.Subscription.Status;
  /** Epoch ms of the next renewal; null when the plan is set to end. */
  renewsAt: number | null;
  /** Epoch ms when the plan ends (cancelled at period end or on a set date); null while it renews. */
  endsAt: number | null;
  /** The subscription's own price, which may differ from the current QUINT price after a price change. */
  unitAmount: number | null;
  currency: string | null;
};

/** The patient's current QUINT subscription (active, past due, …), or null. */
export async function getCurrentSubscription(stripe: Stripe, customerId: string): Promise<PlanSubscription | null> {
  const { data } = await stripe.subscriptions.list({ customer: customerId, status: "all", limit: 10 });
  const current = data.find((subscription) => CURRENT_SUBSCRIPTION_STATUSES.has(subscription.status));
  if (!current) return null;
  const item = current.items.data[0];
  const periodEnd = item?.current_period_end ? item.current_period_end * 1000 : null;
  const endsAt = current.cancel_at ? current.cancel_at * 1000 : current.cancel_at_period_end ? periodEnd : null;
  return {
    status: current.status,
    renewsAt: endsAt ? null : periodEnd,
    endsAt,
    unitAmount: item?.price.unit_amount ?? null,
    currency: item?.price.currency ?? null,
  };
}

/**
 * Everything the plan card needs, read with the signed-in user's identity. Throws on Stripe/network errors.
 * Memoized per request, so the plan card and the review-step action share one set of Clerk/Stripe/Convex calls.
 */
export const getPlanState = cache(async function getPlanState(): Promise<
  | { configured: false }
  | { configured: true; subscription: PlanSubscription | null; eligibility: Eligibility; userId: string }
> {
  const stripe = getStripe();
  if (!stripe) return { configured: false };
  const { userId } = await auth();
  if (!userId) throw new Error("Not signed in");

  const customerId = await findCustomerId(stripe, userId);
  const [subscription, eligibility] = await Promise.all([
    customerId ? getCurrentSubscription(stripe, customerId) : Promise.resolve(null),
    getEligibility(),
  ]);
  return { configured: true, subscription, eligibility, userId };
});
