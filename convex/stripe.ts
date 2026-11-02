"use node";

/**
 * Every Stripe API call lives here (Node runtime). Data writes go through internal mutations in payments.ts.
 *
 * Integration (from Stripe's implementation planner):
 * - Payments: Stripe-hosted Checkout for the clinician visit fee; webhooks drive fulfillment, never the success page.
 * - Connect: marketplace with separate charges and transfers. Clinicians are Accounts v2 recipients (Express
 *   Dashboard, platform-owned pricing and loss liability). Their flat review fee is transferred from the visit
 *   charge (`source_transaction`), so FindRxNow keeps the difference. No application_fee_amount.
 * - Invoicing: the treatment shipment is invoiced after clinician approval and paid on the Hosted Invoice Page.
 * - Tax: `automatic_tax` only when STRIPE_AUTOMATIC_TAX=on, i.e. after a head office and registrations are added.
 *
 * Convex env vars: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, ADMIN_EMAILS, optional STRIPE_AUTOMATIC_TAX=on.
 */
import Stripe from "stripe";
import { ConvexError, v } from "convex/values";
import { BILLING, type BillingItem } from "../src/lib/billing";
import { localizedPath } from "../src/lib/i18n/config";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { action, internalAction, type ActionCtx } from "./_generated/server";
import { requireAdmin } from "./lib/admin";
import { localeValidator, type OrderStatus } from "./validators";

/** Dashboard label for comparing Checkout flows (planner guidance: name + 8 random letters). */
const VISIT_CHECKOUT_IDENTIFIER = "findrxnow_visit_checkout_qvbmtrzk";

const WEBHOOK_EVENTS: Stripe.WebhookEndpointCreateParams.EnabledEvent[] = [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "checkout.session.async_payment_failed",
  "checkout.session.expired",
  "charge.refunded",
  "invoice.finalized",
  "invoice.paid",
  "invoice.payment_failed",
  "invoice.voided",
  "credit_note.created",
];

function stripeClient() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set on this Convex deployment (npx convex env set STRIPE_SECRET_KEY …)");
  return new Stripe(key, { appInfo: { name: "FindRxNow", url: "https://findrxnow.com" } });
}

const automaticTax = () => process.env.STRIPE_AUTOMATIC_TAX === "on";

/** Checkout return URLs may only point back at this site (local dev, Vercel previews, findrxnow.com). */
function trustedOrigin(origin: string) {
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    throw new ConvexError("Invalid return origin");
  }
  const host = url.hostname;
  const local = url.protocol === "http:" && (host === "localhost" || host === "127.0.0.1");
  const hosted =
    url.protocol === "https:" &&
    (host === "findrxnow.com" || host.endsWith(".findrxnow.com") || /^findrxnow[a-z0-9-]*\.vercel\.app$/.test(host));
  if (!local && !hosted) throw new ConvexError("Unsupported return origin");
  return url.origin;
}

async function activePrice(stripe: Stripe, item: BillingItem) {
  const { data } = await stripe.prices.list({ lookup_keys: [BILLING[item].lookupKey], active: true, limit: 1 });
  if (!data[0]) throw new ConvexError("Stripe catalog is not set up yet. Run `npx convex run stripe:setup`.");
  return data[0];
}

async function ensureCustomer(
  ctx: ActionCtx,
  stripe: Stripe,
  user: { userId: Id<"users">; email: string | null; name: string | null; stripeCustomerId: string | null },
) {
  if (user.stripeCustomerId) return user.stripeCustomerId;
  // Contact details only. Never put assessment answers, conditions or medications in Stripe.
  const customer = await stripe.customers.create(
    { email: user.email ?? undefined, name: user.name ?? undefined, metadata: { convex_user_id: user.userId } },
    { idempotencyKey: `customer-${user.userId}` },
  );
  await ctx.runMutation(internal.payments.setStripeCustomer, { userId: user.userId, stripeCustomerId: customer.id });
  return customer.id;
}

/** Charge id and receipt for a PaymentIntent (used to fund clinician transfers and to show the receipt). */
async function paymentDetails(stripe: Stripe, paymentIntent: string | Stripe.PaymentIntent | null | undefined) {
  if (!paymentIntent) return {};
  const id = typeof paymentIntent === "string" ? paymentIntent : paymentIntent.id;
  const intent = await stripe.paymentIntents.retrieve(id, { expand: ["latest_charge"] });
  const charge = typeof intent.latest_charge === "object" ? intent.latest_charge : null;
  return {
    paymentIntentId: intent.id,
    chargeId: charge?.id ?? (typeof intent.latest_charge === "string" ? intent.latest_charge : undefined),
    receiptUrl: charge?.receipt_url ?? undefined,
  };
}

/* ───────────────────────── Payments ───────────────────────── */

/** Starts Stripe-hosted Checkout for the clinician visit fee and returns the URL to redirect to. */
export const createVisitCheckout = action({
  args: { origin: v.string(), locale: localeValidator },
  handler: async (ctx, { origin, locale }): Promise<{ url: string }> => {
    const base = trustedOrigin(origin);
    const user = await ctx.runMutation(internal.payments.prepareCheckout, {});
    if (user.hasPaidVisit) throw new ConvexError("Your clinician visit is already paid.");

    const stripe = stripeClient();
    const [customer, price] = await Promise.all([ensureCustomer(ctx, stripe, user), activePrice(stripe, "visit")]);
    const accountUrl = `${base}${localizedPath(locale, "/account")}`;
    const transferGroup = `visit_${crypto.randomUUID()}`;
    const tax = automaticTax();

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer,
      line_items: [{ price: price.id, quantity: 1 }],
      // No payment_method_types: dynamic payment methods are managed in the Dashboard.
      success_url: `${accountUrl}?checkout=success`,
      cancel_url: `${accountUrl}?checkout=cancelled`,
      locale: locale === "es" ? "es" : "en",
      client_reference_id: user.userId,
      metadata: { convex_user_id: user.userId, item: "visit" },
      payment_intent_data: {
        transfer_group: transferGroup,
        description: BILLING.visit.productName,
        metadata: { convex_user_id: user.userId, item: "visit" },
      },
      automatic_tax: { enabled: tax },
      ...(tax ? { billing_address_collection: "required" as const, customer_update: { address: "auto" as const } } : {}),
      expires_at: Math.floor(Date.now() / 1000) + 60 * 60,
      integration_identifier: VISIT_CHECKOUT_IDENTIFIER,
    });
    if (!session.url) throw new Error("Stripe did not return a Checkout URL");

    await ctx.runMutation(internal.payments.createPendingOrder, {
      userId: user.userId,
      item: "visit",
      status: "pending",
      amount: session.amount_total ?? price.unit_amount ?? BILLING.visit.amount,
      currency: session.currency ?? BILLING.currency,
      checkoutSessionId: session.id,
      transferGroup,
    });
    return { url: session.url };
  },
});

/* ───────────────────────── Webhooks ───────────────────────── */

export const handleWebhook = internalAction({
  args: { payload: v.string(), signature: v.string() },
  handler: async (ctx, { payload, signature }): Promise<{ ok: true } | { ok: false; error: string }> => {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) return { ok: false, error: "STRIPE_WEBHOOK_SECRET is not set" };
    const stripe = stripeClient();

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(payload, signature, secret);
    } catch (error) {
      return { ok: false, error: `Signature verification failed: ${(error as Error).message}` };
    }
    const base = { eventId: event.id, type: event.type };

    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object;
        // With delayed payment methods the session completes while still unpaid; wait for async_payment_succeeded.
        const paid = session.payment_status !== "unpaid";
        await ctx.runMutation(internal.payments.applyCheckoutEvent, {
          ...base,
          checkoutSessionId: session.id,
          status: paid ? "paid" : "pending",
          amount: session.amount_total ?? undefined,
          tax: session.total_details?.amount_tax ?? undefined,
          ...(paid ? await paymentDetails(stripe, session.payment_intent) : {}),
        });
        break;
      }
      case "checkout.session.async_payment_failed":
      case "checkout.session.expired": {
        const status: OrderStatus = event.type === "checkout.session.expired" ? "expired" : "failed";
        await ctx.runMutation(internal.payments.applyCheckoutEvent, { ...base, checkoutSessionId: event.data.object.id, status });
        break;
      }
      case "charge.refunded": {
        const charge = event.data.object;
        const paymentIntentId = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
        if (paymentIntentId) {
          await ctx.runMutation(internal.payments.applyRefund, { ...base, paymentIntentId, fullyRefunded: charge.refunded });
        }
        break;
      }
      case "invoice.finalized":
      case "invoice.voided":
      case "invoice.paid": {
        const invoice = event.data.object;
        if (!invoice.id) break;
        const status: OrderStatus = event.type === "invoice.paid" ? "paid" : event.type === "invoice.voided" ? "void" : "open";
        let details = {};
        if (status === "paid") {
          // Invoices no longer expose payment_intent directly; read it from invoice.payments.
          const full = await stripe.invoices.retrieve(invoice.id, { expand: ["payments"] });
          const payment = full.payments?.data.find((p) => p.status === "paid") ?? full.payments?.data[0];
          details = await paymentDetails(stripe, payment?.payment.payment_intent);
        }
        await ctx.runMutation(internal.payments.applyInvoiceEvent, {
          ...base,
          invoiceId: invoice.id,
          status,
          hostedInvoiceUrl: invoice.hosted_invoice_url ?? undefined,
          amount: invoice.total,
          tax: invoice.total_taxes?.reduce((sum, t) => sum + t.amount, 0),
          ...details,
        });
        break;
      }
      case "invoice.payment_failed":
        // The invoice stays open and payable on the Hosted Invoice Page; Stripe's retry and reminder settings apply.
        console.info(`Invoice payment failed: ${event.data.object.id}`);
        break;
      case "credit_note.created":
        console.info(`Credit note ${event.data.object.id} for invoice ${String(event.data.object.invoice)}`);
        break;
      default:
        console.info(`Unhandled Stripe event ${event.type}`);
    }
    return { ok: true };
  },
});

/* ───────────────────────── Connect: clinicians (admin only) ───────────────────────── */

function transfersStatus(account: Stripe.V2.Core.Account) {
  return account.configuration?.recipient?.capabilities?.stripe_balance?.stripe_transfers?.status ?? "unknown";
}

/** Creates a clinician connected account: Accounts v2 recipient, Express Dashboard, platform-owned fees and losses. */
export const createClinician = action({
  args: { name: v.string(), email: v.string() },
  handler: async (ctx, { name, email }): Promise<Id<"clinicians">> => {
    await requireAdmin(ctx);
    const stripe = stripeClient();
    const account = await stripe.v2.core.accounts.create({
      contact_email: email.trim(),
      display_name: name.trim(),
      dashboard: "express",
      identity: { country: "us", entity_type: "individual" },
      defaults: {
        currency: BILLING.currency,
        locales: ["en-US"],
        responsibilities: { fees_collector: "application", losses_collector: "application" },
      },
      configuration: { recipient: { capabilities: { stripe_balance: { stripe_transfers: { requested: true } } } } },
      include: ["configuration.recipient"],
    });
    return await ctx.runMutation(internal.payments.upsertClinician, {
      name: name.trim(),
      email: email.trim(),
      stripeAccountId: account.id,
      transfersStatus: transfersStatus(account),
    });
  },
});

/** Re-reads the clinician's transfer capability from Stripe (onboarding progress). */
export const refreshClinician = action({
  args: { clinicianId: v.id("clinicians") },
  handler: async (ctx, { clinicianId }): Promise<string> => {
    await requireAdmin(ctx);
    const clinician = await ctx.runQuery(internal.payments.getClinician, { clinicianId });
    if (!clinician) throw new ConvexError("Clinician not found");
    const account = await stripeClient().v2.core.accounts.retrieve(clinician.stripeAccountId, { include: ["configuration.recipient"] });
    const status = transfersStatus(account);
    await ctx.runMutation(internal.payments.upsertClinician, { ...clinician, transfersStatus: status });
    return status;
  },
});

/** Account Session for the embedded onboarding, notification banner, payouts and account management components. */
export const clinicianAccountSession = action({
  args: { clinicianId: v.id("clinicians") },
  handler: async (ctx, { clinicianId }): Promise<string> => {
    await requireAdmin(ctx);
    const clinician = await ctx.runQuery(internal.payments.getClinician, { clinicianId });
    if (!clinician) throw new ConvexError("Clinician not found");
    const session = await stripeClient().accountSessions.create({
      account: clinician.stripeAccountId,
      components: {
        account_onboarding: { enabled: true, features: { external_account_collection: true } },
        notification_banner: { enabled: true, features: { external_account_collection: true } },
        account_management: { enabled: true, features: { external_account_collection: true } },
        payouts: { enabled: true },
      },
    });
    return session.client_secret;
  },
});

/** One-time login link to the clinician's Express Dashboard (earnings, payouts, bank details). */
export const clinicianDashboardLink = action({
  args: { clinicianId: v.id("clinicians") },
  handler: async (ctx, { clinicianId }): Promise<string> => {
    await requireAdmin(ctx);
    const clinician = await ctx.runQuery(internal.payments.getClinician, { clinicianId });
    if (!clinician) throw new ConvexError("Clinician not found");
    const link = await stripeClient().accounts.createLoginLink(clinician.stripeAccountId);
    return link.url;
  },
});

/**
 * Pays the clinician's flat review fee from a paid visit. `source_transaction` ties the transfer to the patient's
 * charge, so it waits for those funds; the idempotency key prevents paying twice for one order.
 */
export const releaseClinicianFee = action({
  args: { orderId: v.id("orders"), clinicianId: v.id("clinicians") },
  handler: async (ctx, { orderId, clinicianId }): Promise<string> => {
    await requireAdmin(ctx);
    const [order, clinician] = await Promise.all([
      ctx.runQuery(internal.payments.getOrder, { orderId }),
      ctx.runQuery(internal.payments.getClinician, { clinicianId }),
    ]);
    if (!order || !clinician) throw new ConvexError("Order or clinician not found");
    if (order.item !== "visit" || order.status !== "paid" || !order.chargeId) throw new ConvexError("Only paid visits fund a review fee");
    if (order.transferId) throw new ConvexError("The clinician was already paid for this visit");

    const stripe = stripeClient();
    const account = await stripe.v2.core.accounts.retrieve(clinician.stripeAccountId, { include: ["configuration.recipient"] });
    const status = transfersStatus(account);
    if (status !== "active") {
      await ctx.runMutation(internal.payments.upsertClinician, { ...clinician, transfersStatus: status });
      throw new ConvexError(`The clinician can't receive transfers yet (status: ${status}). Finish onboarding first.`);
    }

    const transfer = await stripe.transfers.create(
      {
        amount: BILLING.clinicianReviewFee,
        currency: order.currency,
        destination: clinician.stripeAccountId,
        source_transaction: order.chargeId,
        transfer_group: order.transferGroup,
        description: "Clinician review fee",
        metadata: { convex_order_id: orderId, convex_clinician_id: clinicianId },
      },
      { idempotencyKey: `clinician-fee-${orderId}` },
    );
    await ctx.runMutation(internal.payments.recordTransfer, {
      orderId,
      clinicianId,
      transferId: transfer.id,
      transferAmount: transfer.amount,
    });
    return transfer.id;
  },
});

/* ───────────────────────── Invoicing (admin only) ───────────────────────── */

/** After a clinician approves treatment: invoice the patient for the shipment, payable on the Hosted Invoice Page. */
export const sendTreatmentInvoice = action({
  args: { visitOrderId: v.id("orders") },
  handler: async (ctx, { visitOrderId }): Promise<string> => {
    await requireAdmin(ctx);
    const visit = await ctx.runQuery(internal.payments.getOrder, { orderId: visitOrderId });
    if (!visit || visit.item !== "visit" || visit.status !== "paid") throw new ConvexError("Invoice only patients with a paid visit");
    const user = await ctx.runQuery(internal.payments.getUser, { userId: visit.userId });
    if (!user?.stripeCustomerId) throw new ConvexError("Patient has no Stripe customer");

    const stripe = stripeClient();
    const price = await activePrice(stripe, "treatment");
    const tax = automaticTax();
    const invoice = await stripe.invoices.create(
      {
        customer: user.stripeCustomerId,
        collection_method: "send_invoice",
        days_until_due: 7,
        auto_advance: true,
        automatic_tax: { enabled: tax },
        pending_invoice_items_behavior: "exclude",
        metadata: { convex_user_id: visit.userId, convex_visit_order_id: visitOrderId, item: "treatment" },
      },
      { idempotencyKey: `treatment-invoice-${visitOrderId}` },
    );
    if (!invoice.id) throw new Error("Stripe did not return an invoice id");
    await stripe.invoiceItems.create(
      { customer: user.stripeCustomerId, invoice: invoice.id, pricing: { price: price.id } },
      { idempotencyKey: `treatment-invoice-item-${visitOrderId}` },
    );
    const finalized = await stripe.invoices.finalizeInvoice(invoice.id);
    // Emails the invoice to the patient (sandboxes only email addresses on your Stripe team).
    await stripe.invoices.sendInvoice(invoice.id);

    await ctx.runMutation(internal.payments.createPendingOrder, {
      userId: visit.userId,
      item: "treatment",
      status: "open",
      amount: finalized.total,
      currency: finalized.currency,
      invoiceId: invoice.id,
      hostedInvoiceUrl: finalized.hosted_invoice_url ?? undefined,
    });
    return finalized.hosted_invoice_url ?? invoice.id;
  },
});

/* ───────────────────────── One-time setup ───────────────────────── */

/**
 * Idempotent: creates the Products/Prices from src/lib/billing.ts and the webhook endpoint for this deployment.
 * Run with `npx convex run stripe:setup`. Prints the webhook signing secret only when the endpoint is new.
 */
export const setup = internalAction({
  args: {},
  handler: async () => {
    const stripe = stripeClient();
    const prices: Record<string, string> = {};
    for (const item of ["visit", "treatment"] as const) {
      const spec = BILLING[item];
      const existing = await stripe.prices.list({ lookup_keys: [spec.lookupKey], active: true, limit: 1 });
      if (existing.data[0]) {
        prices[item] = existing.data[0].id;
        continue;
      }
      const product = await stripe.products.create(
        { name: spec.productName, tax_code: spec.taxCode, metadata: { item } },
        { idempotencyKey: `product-${spec.lookupKey}` },
      );
      const price = await stripe.prices.create(
        {
          product: product.id,
          currency: BILLING.currency,
          unit_amount: spec.amount,
          tax_behavior: "exclusive",
          lookup_key: spec.lookupKey,
          transfer_lookup_key: true,
        },
        { idempotencyKey: `price-${spec.lookupKey}` },
      );
      prices[item] = price.id;
    }

    const siteUrl = process.env.CONVEX_SITE_URL;
    if (!siteUrl) throw new Error("CONVEX_SITE_URL is not available");
    const url = `${siteUrl}/stripe/webhook`;
    const endpoints = await stripe.webhookEndpoints.list({ limit: 100 });
    const current = endpoints.data.find((endpoint) => endpoint.url === url);
    if (current) {
      await stripe.webhookEndpoints.update(current.id, { enabled_events: WEBHOOK_EVENTS });
      return { prices, webhook: { id: current.id, url, secret: null } };
    }
    const created = await stripe.webhookEndpoints.create({
      url,
      enabled_events: WEBHOOK_EVENTS,
      api_version: Stripe.API_VERSION as Stripe.WebhookEndpointCreateParams.ApiVersion,
      description: "FindRxNow Convex webhook",
    });
    return { prices, webhook: { id: created.id, url, secret: created.secret ?? null } };
  },
});
