"use server";

import { auth } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { findCustomerId, getCurrentSubscription, getEligibility, getOrCreateCustomerId } from "@/lib/billing";
import { isLocale, localizedPath, type Locale } from "@/lib/i18n/config";
import { getPortalConfigurationId, getQuintPrice, getStripe } from "@/lib/stripe";

/*
 * Payment actions for the account page. Everything is decided on the server from the signed-in session: the
 * only input taken from the browser is the page language (validated), so the price, the customer and the
 * eligibility check can't be tampered with. Failures never surface as a crash screen: the patient lands back on
 * the account page with a localized "payment unavailable" notice.
 */

const CHECKOUT_LIFETIME_SECONDS = 30 * 60; // Stripe's minimum; keeps stale, payable sessions short-lived.

/** Hosts this deployment may send Stripe back to: the Vercel deployment/branch/production URLs and the site URL. */
function trustedHosts(): string[] {
  const fromUrl = (value?: string) => {
    try {
      return value ? new URL(value).host : undefined;
    } catch {
      return undefined;
    }
  };
  const hosts = [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    fromUrl(process.env.NEXT_PUBLIC_SITE_URL),
  ];
  return hosts.filter((host): host is string => Boolean(host));
}

/**
 * Origin to build Stripe return URLs from: the request's host when it is one of this deployment's own hosts
 * (or localhost when running locally), otherwise the canonical site URL. A forged Host / X-Forwarded-Host can't
 * point a checkout or portal return at another domain.
 */
async function returnOrigin(): Promise<string> {
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].trim().toLowerCase();
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) && process.env.VERCEL !== "1";
  const trusted = trustedHosts();
  if (local) return `http://${host}`;
  if (trusted.includes(host)) return `https://${host}`;
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  if (trusted[0]) return `https://${trusted[0]}`;
  return "http://localhost:3000";
}

function accountUrl(origin: string, locale: Locale, query?: string) {
  return `${origin}${localizedPath(locale, "/account")}${query ? `?${query}` : ""}`;
}

/** Starts a Stripe Checkout session for the monthly QUINT plan and sends the patient to it. */
export async function startCheckout(lang: string): Promise<void> {
  const locale: Locale = isLocale(lang) ? lang : "en";
  const { userId } = await auth();
  if (!userId) redirect(localizedPath(locale, "/sign-in"));
  const origin = await returnOrigin();

  let target: string;
  try {
    target = await checkoutTarget(userId, locale, origin);
  } catch (error) {
    console.error("startCheckout failed", error);
    target = accountUrl(origin, locale, "checkout=unavailable");
  }
  redirect(target);
}

async function checkoutTarget(userId: string, locale: Locale, origin: string): Promise<string> {
  const stripe = getStripe();
  const price = await getQuintPrice();
  if (!stripe || !price) return accountUrl(origin, locale, "checkout=unavailable");

  const eligibility = await getEligibility();
  if (!eligibility.eligible) return accountUrl(origin, locale, "checkout=ineligible");

  const customerId = await getOrCreateCustomerId(stripe, userId);
  // One plan per patient: never open a checkout while a subscription is active, past due or pending…
  if (await getCurrentSubscription(stripe, customerId)) return accountUrl(origin, locale, "checkout=already");
  // …and close any checkout still open in another tab, so only the newest session can be paid.
  const open = await stripe.checkout.sessions.list({ customer: customerId, status: "open", limit: 20 });
  await Promise.all(open.data.map((session) => stripe.checkout.sessions.expire(session.id)));

  // Recorded on the session and the subscription so the care team sees which paid plans need a safety review.
  const reviewMetadata = {
    clerkUserId: userId,
    assessmentId: eligibility.assessmentId,
    safetyFlags: eligibility.safetyFlags.join(",") || "none",
    providerReviewRequired: eligibility.safetyFlags.length > 0 ? "true" : "false",
    app: "findrxnow",
  };
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: price.id, quantity: 1 }],
    expires_at: Math.floor(Date.now() / 1000) + CHECKOUT_LIFETIME_SECONDS,
    success_url: accountUrl(origin, locale, "checkout=success&session_id={CHECKOUT_SESSION_ID}"),
    cancel_url: accountUrl(origin, locale, "checkout=cancelled"),
    client_reference_id: userId,
    metadata: reviewMetadata,
    subscription_data: { metadata: reviewMetadata },
    // The prescription ships to the patient, so collect a US delivery address and keep it on the customer.
    shipping_address_collection: { allowed_countries: ["US"] },
    customer_update: { address: "auto", shipping: "auto", name: "auto" },
    billing_address_collection: "auto",
    locale: locale === "es" ? "es-419" : "en",
  });
  return session.url ?? accountUrl(origin, locale, "checkout=unavailable");
}

/** Opens the Stripe billing portal (card, invoices, cancellation) for the patient's plan. */
export async function openBillingPortal(lang: string): Promise<void> {
  const locale: Locale = isLocale(lang) ? lang : "en";
  const { userId } = await auth();
  if (!userId) redirect(localizedPath(locale, "/sign-in"));
  const origin = await returnOrigin();

  let target: string;
  try {
    target = await portalTarget(userId, locale, origin);
  } catch (error) {
    console.error("openBillingPortal failed", error);
    target = accountUrl(origin, locale, "checkout=unavailable");
  }
  redirect(target);
}

async function portalTarget(userId: string, locale: Locale, origin: string): Promise<string> {
  const stripe = getStripe();
  if (!stripe) return accountUrl(origin, locale, "checkout=unavailable");
  const customerId = await findCustomerId(stripe, userId);
  if (!customerId) return accountUrl(origin, locale);

  const open = (configuration: string) =>
    stripe.billingPortal.sessions.create({
      customer: customerId,
      configuration,
      return_url: accountUrl(origin, locale),
      locale: locale === "es" ? "es-419" : "en",
    });
  // A cached configuration may have been deactivated in the dashboard: retry once with a fresh lookup.
  const portal = await open(await getPortalConfigurationId(stripe)).catch(async () =>
    open(await getPortalConfigurationId(stripe, true)),
  );
  return portal.url;
}
