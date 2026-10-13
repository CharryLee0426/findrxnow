import type { AuthConfig } from "convex/server";

// Clerk session tokens carry `aud: "convex"` (configured as a session claim on the Clerk instance).
// CLERK_JWT_ISSUER_DOMAIN is the Clerk Frontend API URL, set with `npx convex env set`.
export default {
  providers: [
    {
      domain: process.env.CLERK_JWT_ISSUER_DOMAIN!,
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;
