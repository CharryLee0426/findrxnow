import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { answersValidator, conditionValidator, localeValidator, orderStatusValidator, severityValidator } from "./validators";

export default defineSchema({
  users: defineTable({
    tokenIdentifier: v.string(),
    clerkUserId: v.string(),
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    pictureUrl: v.optional(v.string()),
    /** Language explicitly chosen by the user; follows them across devices. */
    locale: v.optional(localeValidator),
    /** Stripe Customer (cus_…) used for checkout, receipts and invoices. Holds email/name only, never health data. */
    stripeCustomerId: v.optional(v.string()),
    updatedAt: v.number(),
  }).index("by_token", ["tokenIdentifier"]),

  /**
   * One row per thing a patient pays for: the clinician visit (Checkout) or a treatment shipment (Invoice).
   * The visit charge also funds the clinician's review fee (separate charges and transfers).
   */
  orders: defineTable({
    userId: v.id("users"),
    item: v.union(v.literal("visit"), v.literal("treatment")),
    status: orderStatusValidator,
    amount: v.number(),
    currency: v.string(),
    tax: v.optional(v.number()),
    checkoutSessionId: v.optional(v.string()),
    invoiceId: v.optional(v.string()),
    hostedInvoiceUrl: v.optional(v.string()),
    paymentIntentId: v.optional(v.string()),
    chargeId: v.optional(v.string()),
    receiptUrl: v.optional(v.string()),
    paidAt: v.optional(v.number()),
    /** Connect: transfer_group shared by the charge and the clinician transfer it funds. */
    transferGroup: v.optional(v.string()),
    /** Connect: the clinician paid from this order, and the transfer that paid them. */
    clinicianId: v.optional(v.id("clinicians")),
    transferId: v.optional(v.string()),
    transferAmount: v.optional(v.number()),
    transferredAt: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_checkout_session", ["checkoutSessionId"])
    .index("by_invoice", ["invoiceId"])
    .index("by_payment_intent", ["paymentIntentId"]),

  /** Clinicians as Stripe connected accounts (Accounts v2, recipient configuration, Express Dashboard). */
  clinicians: defineTable({
    name: v.string(),
    email: v.string(),
    stripeAccountId: v.string(),
    /** configuration.recipient.capabilities.stripe_balance.stripe_transfers.status, refreshed from Stripe. */
    transfersStatus: v.string(),
    updatedAt: v.number(),
  }).index("by_account", ["stripeAccountId"]),

  /** Stripe event ids already handled, so webhook retries are processed once. */
  stripeEvents: defineTable({ eventId: v.string(), type: v.string(), processedAt: v.number() }).index("by_event", ["eventId"]),

  assessments: defineTable({
    /** Unset until the anonymous submitter signs up or signs in and claims it. */
    userId: v.optional(v.id("users")),
    /** SHA-256 of the one-time claim token kept in the submitter's browser. */
    claimTokenHash: v.optional(v.string()),
    answers: answersValidator,
    score: v.number(),
    severity: severityValidator,
    needsTreatment: v.boolean(),
    safetyFlags: v.array(conditionValidator),
    locale: localeValidator,
    submittedAt: v.number(),
    claimedAt: v.optional(v.number()),
  })
    .index("by_user", ["userId"])
    .index("by_claim_token_hash", ["claimTokenHash"]),
});
