import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";

const http = httpRouter();

/**
 * Stripe webhook endpoint: https://<deployment>.convex.site/stripe/webhook
 * Registered by `npx convex run stripe:setup`; its signing secret lives in the STRIPE_WEBHOOK_SECRET env var.
 */
http.route({
  path: "/stripe/webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const signature = request.headers.get("stripe-signature");
    if (!signature) return new Response("Missing Stripe-Signature header", { status: 400 });
    // The raw body is required for signature verification; don't parse it before handing it over.
    const result = await ctx.runAction(internal.stripe.handleWebhook, { payload: await request.text(), signature });
    return new Response(result.ok ? "ok" : result.error, { status: result.ok ? 200 : 400 });
  }),
});

export default http;
