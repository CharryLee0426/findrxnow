import { ConvexError, v } from "convex/values";
import { scoreAssessment } from "../src/lib/assessment";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { getCurrentUser, upsertCurrentUser } from "./lib/users";
import { answersValidator, localeValidator } from "./validators";

const MIN_CLAIM_TOKEN_LENGTH = 32;

async function sha256(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * Stores a completed questionnaire. The score is recomputed here rather than trusted from the client.
 * Signed-in users are linked immediately; anonymous submissions keep a claim-token hash so the same
 * browser can attach the result to the account it signs up or signs in with.
 */
export const submit = mutation({
  args: { answers: answersValidator, locale: localeValidator, claimToken: v.optional(v.string()) },
  handler: async (ctx, { answers, locale, claimToken }) => {
    const result = scoreAssessment(answers);
    const identity = await ctx.auth.getUserIdentity();

    let userId: Id<"users"> | undefined;
    let claimTokenHash: string | undefined;
    if (identity) {
      userId = await upsertCurrentUser(ctx);
    } else {
      if (!claimToken || claimToken.length < MIN_CLAIM_TOKEN_LENGTH) {
        throw new ConvexError("Anonymous submissions require a claim token.");
      }
      claimTokenHash = await sha256(claimToken);
    }

    const assessmentId = await ctx.db.insert("assessments", {
      userId,
      claimTokenHash,
      answers: { ...answers, conditions: result.safetyFlags },
      ...result,
      locale,
      submittedAt: Date.now(),
    });

    return { assessmentId, linked: userId !== undefined, ...result };
  },
});

/** Links an anonymous submission to the signed-in user. The token is single-use. */
export const claim = mutation({
  args: { claimToken: v.string() },
  handler: async (ctx, { claimToken }) => {
    const userId = await upsertCurrentUser(ctx);
    const claimTokenHash = await sha256(claimToken);
    const assessment = await ctx.db
      .query("assessments")
      .withIndex("by_claim_token_hash", (q) => q.eq("claimTokenHash", claimTokenHash))
      .unique();
    if (!assessment) return null;

    await ctx.db.patch(assessment._id, { userId, claimTokenHash: undefined, claimedAt: Date.now() });
    return assessment._id;
  },
});

export const latestForMe = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;
    const assessment = await ctx.db
      .query("assessments")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .first();
    if (!assessment) return null;

    const { _id, answers, score, severity, needsTreatment, safetyFlags, locale, submittedAt } = assessment;
    return { _id, answers, score, severity, needsTreatment, safetyFlags, locale, submittedAt };
  },
});
