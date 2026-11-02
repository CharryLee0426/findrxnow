import { ConvexError } from "convex/values";
import type { ActionCtx, QueryCtx } from "../_generated/server";

/**
 * Staff-only Stripe operations (clinician onboarding, payouts, invoices) require the signed-in Clerk email to be
 * listed in the Convex env var ADMIN_EMAILS (comma-separated). Unset means nobody is an admin.
 */
export async function isAdmin(ctx: QueryCtx | ActionCtx): Promise<boolean> {
  const identity = await ctx.auth.getUserIdentity();
  // Clerk only puts a verified primary address in the `email` session claim.
  const email = identity?.email?.trim().toLowerCase();
  if (!email) return false;
  const allowed = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email);
}

export async function requireAdmin(ctx: QueryCtx | ActionCtx) {
  if (!(await isAdmin(ctx))) throw new ConvexError("Admins only");
}
