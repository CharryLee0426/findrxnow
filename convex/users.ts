import { mutation, query } from "./_generated/server";
import { getCurrentUser, upsertCurrentUser } from "./lib/users";
import { localeValidator } from "./validators";

export const me = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return null;
    return { _id: user._id, locale: user.locale ?? null, createdAt: user._creationTime };
  },
});

export const ensure = mutation({
  args: {},
  handler: async (ctx) => {
    await upsertCurrentUser(ctx);
    return null;
  },
});

export const setLocale = mutation({
  args: { locale: localeValidator },
  handler: async (ctx, { locale }) => {
    const userId = await upsertCurrentUser(ctx);
    await ctx.db.patch(userId, { locale, updatedAt: Date.now() });
    return null;
  },
});
