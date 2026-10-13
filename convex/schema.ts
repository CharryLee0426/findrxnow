import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { answersValidator, conditionValidator, localeValidator, severityValidator } from "./validators";

export default defineSchema({
  users: defineTable({
    tokenIdentifier: v.string(),
    clerkUserId: v.string(),
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    pictureUrl: v.optional(v.string()),
    /** Language explicitly chosen by the user; follows them across devices. */
    locale: v.optional(localeValidator),
    updatedAt: v.number(),
  }).index("by_token", ["tokenIdentifier"]),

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
