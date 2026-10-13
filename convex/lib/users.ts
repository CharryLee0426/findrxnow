import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

function clean(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export async function getCurrentUser(ctx: QueryCtx): Promise<Doc<"users"> | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  return await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();
}

/** Creates or refreshes the user row from the verified Clerk token (name/email/picture are session claims). */
export async function upsertCurrentUser(ctx: MutationCtx): Promise<Id<"users">> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new ConvexError("Not authenticated");

  const profile = {
    email: clean(identity.email),
    name: clean(identity.name),
    pictureUrl: clean(identity.pictureUrl),
  };

  const existing = await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();

  if (existing) {
    const changed = (Object.keys(profile) as Array<keyof typeof profile>).some((key) => existing[key] !== profile[key]);
    if (changed) await ctx.db.patch(existing._id, { ...profile, updatedAt: Date.now() });
    return existing._id;
  }

  return await ctx.db.insert("users", {
    tokenIdentifier: identity.tokenIdentifier,
    clerkUserId: identity.subject,
    ...profile,
    updatedAt: Date.now(),
  });
}
