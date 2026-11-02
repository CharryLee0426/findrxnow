import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, internalQuery, query, type MutationCtx } from "./_generated/server";
import { isAdmin, requireAdmin } from "./lib/admin";
import { getCurrentUser, upsertCurrentUser } from "./lib/users";
import { orderStatusValidator } from "./validators";

/* ───────────────────────── Patient-facing ───────────────────────── */

function publicOrder(order: Doc<"orders">) {
  return {
    _id: order._id,
    item: order.item,
    status: order.status,
    amount: order.amount,
    currency: order.currency,
    tax: order.tax ?? null,
    receiptUrl: order.receiptUrl ?? null,
    hostedInvoiceUrl: order.status === "open" ? (order.hostedInvoiceUrl ?? null) : null,
    paidAt: order.paidAt ?? null,
    createdAt: order._creationTime,
  };
}

export type PublicOrder = ReturnType<typeof publicOrder>;

/** Latest visit payment and latest treatment invoice for the signed-in patient. */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;
    const orders = await ctx.db
      .query("orders")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(20);
    // A paid visit wins over newer abandoned attempts; otherwise show the most recent attempt.
    const visits = orders.filter((o) => o.item === "visit");
    const visit = visits.find((o) => o.status === "paid" || o.status === "refunded") ?? visits[0];
    const treatment = orders.find((o) => o.item === "treatment" && o.status !== "void");
    return { visit: visit ? publicOrder(visit) : null, treatment: treatment ? publicOrder(treatment) : null };
  },
});

/* ───────────────────────── Checkout (called from stripe.ts actions) ───────────────────────── */

/** Upserts the caller's user row (auth propagates from the calling action) and returns what checkout needs. */
export const prepareCheckout = internalMutation({
  args: {},
  handler: async (ctx) => {
    const userId = await upsertCurrentUser(ctx);
    const user = (await ctx.db.get(userId))!;
    const paidVisit = await ctx.db
      .query("orders")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .filter((q) => q.and(q.eq(q.field("item"), "visit"), q.eq(q.field("status"), "paid")))
      .first();
    return {
      userId,
      email: user.email ?? null,
      name: user.name ?? null,
      stripeCustomerId: user.stripeCustomerId ?? null,
      hasPaidVisit: paidVisit !== null,
    };
  },
});

export const setStripeCustomer = internalMutation({
  args: { userId: v.id("users"), stripeCustomerId: v.string() },
  handler: async (ctx, { userId, stripeCustomerId }) => {
    await ctx.db.patch(userId, { stripeCustomerId, updatedAt: Date.now() });
  },
});

export const createPendingOrder = internalMutation({
  args: {
    userId: v.id("users"),
    item: v.union(v.literal("visit"), v.literal("treatment")),
    status: orderStatusValidator,
    amount: v.number(),
    currency: v.string(),
    checkoutSessionId: v.optional(v.string()),
    invoiceId: v.optional(v.string()),
    hostedInvoiceUrl: v.optional(v.string()),
    transferGroup: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("orders", { ...args, updatedAt: Date.now() });
  },
});

/* ───────────────────────── Webhook writes (called from stripe.ts handleWebhook) ───────────────────────── */

/** Records the event id; returns false if it was already processed (Stripe retries and may deliver twice). */
async function firstDelivery(ctx: MutationCtx, eventId: string, type: string) {
  const seen = await ctx.db
    .query("stripeEvents")
    .withIndex("by_event", (q) => q.eq("eventId", eventId))
    .unique();
  if (seen) return false;
  await ctx.db.insert("stripeEvents", { eventId, type, processedAt: Date.now() });
  return true;
}

const paymentDetails = {
  paymentIntentId: v.optional(v.string()),
  chargeId: v.optional(v.string()),
  receiptUrl: v.optional(v.string()),
  amount: v.optional(v.number()),
  tax: v.optional(v.number()),
};

function definedOnly<T extends Record<string, unknown>>(value: T) {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as Partial<T>;
}

export const applyCheckoutEvent = internalMutation({
  args: {
    eventId: v.string(),
    type: v.string(),
    checkoutSessionId: v.string(),
    status: orderStatusValidator,
    ...paymentDetails,
  },
  handler: async (ctx, { eventId, type, checkoutSessionId, status, ...details }) => {
    if (!(await firstDelivery(ctx, eventId, type))) return;
    const order = await ctx.db
      .query("orders")
      .withIndex("by_checkout_session", (q) => q.eq("checkoutSessionId", checkoutSessionId))
      .unique();
    if (!order) {
      console.warn(`No order for Checkout Session ${checkoutSessionId} (${type})`);
      return;
    }
    // Never downgrade a paid order because of a late or out-of-order event.
    if (order.status === "paid" && status !== "paid") return;
    await ctx.db.patch(order._id, {
      status,
      ...definedOnly(details),
      ...(status === "paid" && !order.paidAt ? { paidAt: Date.now() } : {}),
      updatedAt: Date.now(),
    });
  },
});

export const applyInvoiceEvent = internalMutation({
  args: {
    eventId: v.string(),
    type: v.string(),
    invoiceId: v.string(),
    status: orderStatusValidator,
    hostedInvoiceUrl: v.optional(v.string()),
    ...paymentDetails,
  },
  handler: async (ctx, { eventId, type, invoiceId, status, ...details }) => {
    if (!(await firstDelivery(ctx, eventId, type))) return;
    const order = await ctx.db
      .query("orders")
      .withIndex("by_invoice", (q) => q.eq("invoiceId", invoiceId))
      .unique();
    if (!order) {
      console.warn(`No order for invoice ${invoiceId} (${type})`);
      return;
    }
    if (order.status === "paid" && status !== "paid" && status !== "refunded") return;
    await ctx.db.patch(order._id, {
      status,
      ...definedOnly(details),
      ...(status === "paid" && !order.paidAt ? { paidAt: Date.now() } : {}),
      updatedAt: Date.now(),
    });
  },
});

export const applyRefund = internalMutation({
  args: { eventId: v.string(), type: v.string(), paymentIntentId: v.string(), fullyRefunded: v.boolean() },
  handler: async (ctx, { eventId, type, paymentIntentId, fullyRefunded }) => {
    if (!(await firstDelivery(ctx, eventId, type))) return;
    const order = await ctx.db
      .query("orders")
      .withIndex("by_payment_intent", (q) => q.eq("paymentIntentId", paymentIntentId))
      .unique();
    if (order && fullyRefunded) await ctx.db.patch(order._id, { status: "refunded", updatedAt: Date.now() });
  },
});

/* ───────────────────────── Staff console (admin only) ───────────────────────── */

export const amIAdmin = query({ args: {}, handler: async (ctx) => await isAdmin(ctx) });

/** Recent orders and clinicians for the internal payments console. No assessment or health data is returned. */
export const adminOverview = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const orders = await ctx.db.query("orders").order("desc").take(50);
    const users = new Map<Id<"users">, Doc<"users"> | null>();
    for (const order of orders) if (!users.has(order.userId)) users.set(order.userId, await ctx.db.get(order.userId));
    const clinicians = await ctx.db.query("clinicians").order("desc").take(50);
    const clinicianNames = new Map(clinicians.map((c) => [c._id, c.name]));
    return {
      orders: orders.map((order) => ({
        ...publicOrder(order),
        hostedInvoiceUrl: order.hostedInvoiceUrl ?? null,
        patient: users.get(order.userId)?.email ?? users.get(order.userId)?.name ?? "—",
        userId: order.userId,
        clinician: order.clinicianId ? (clinicianNames.get(order.clinicianId) ?? null) : null,
        transferId: order.transferId ?? null,
        transferAmount: order.transferAmount ?? null,
      })),
      clinicians: clinicians.map((c) => ({
        _id: c._id,
        name: c.name,
        email: c.email,
        stripeAccountId: c.stripeAccountId,
        transfersStatus: c.transfersStatus,
      })),
    };
  },
});

export const getOrder = internalQuery({
  args: { orderId: v.id("orders") },
  handler: async (ctx, { orderId }) => await ctx.db.get(orderId),
});

export const getUser = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, { userId }) => await ctx.db.get(userId),
});

export const getClinician = internalQuery({
  args: { clinicianId: v.id("clinicians") },
  handler: async (ctx, { clinicianId }) => await ctx.db.get(clinicianId),
});

export const upsertClinician = internalMutation({
  args: { name: v.string(), email: v.string(), stripeAccountId: v.string(), transfersStatus: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("clinicians")
      .withIndex("by_account", (q) => q.eq("stripeAccountId", args.stripeAccountId))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, { ...args, updatedAt: Date.now() });
      return existing._id;
    }
    return await ctx.db.insert("clinicians", { ...args, updatedAt: Date.now() });
  },
});

export const recordTransfer = internalMutation({
  args: { orderId: v.id("orders"), clinicianId: v.id("clinicians"), transferId: v.string(), transferAmount: v.number() },
  handler: async (ctx, { orderId, ...transfer }) => {
    const order = await ctx.db.get(orderId);
    if (!order) throw new ConvexError("Order not found");
    if (order.transferId && order.transferId !== transfer.transferId) throw new ConvexError("Clinician already paid for this order");
    await ctx.db.patch(orderId, { ...transfer, transferredAt: Date.now(), updatedAt: Date.now() });
  },
});
