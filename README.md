# FindRxNow — official website

Marketing site, ED questionnaire and patient dashboard for FindRxNow. Next.js 16 (App Router, Cache Components), Clerk for auth, Convex for data, English and Spanish.

## Environments

Everything still runs on development services:

- **Clerk**: development instance of the "Vigor" application (`pk_test_…` keys).
- **Convex**: dev deployment of the `findrxnow` project (team `charry-lee`), shared by local dev and Vercel. It needs `CLERK_JWT_ISSUER_DOMAIN` (the Clerk Frontend API URL), set with `npx convex env set`.
- **Vercel**: project `charrylees-projects/findrxnow`, connected to this GitHub repo. Production and Preview env vars hold the Clerk test keys, `NEXT_PUBLIC_CONVEX_URL` (the Convex dev deployment), `STRIPE_SECRET_KEY` (test mode) and `ENABLE_INTERNAL_TOOLS=true`. Pages are `noindex` unless `ALLOW_INDEXING=true`.
- **Stripe**: test-mode sandbox "findrxnow sandbox". The QUINT product has a $99/month price with the lookup key `quint_monthly`.
- **Support email**: set `NEXT_PUBLIC_SUPPORT_EMAIL` to a confirmed, monitored inbox to show it in the footer and on the account page. While it is unset, no contact address is shown.

## Run locally

Two processes, in separate terminals:

```bash
npm run convex   # syncs convex/ to the Convex dev deployment and watches for changes
npm run dev      # Next.js on http://localhost:3000
```

`.env.local` (git-ignored) holds the Clerk keys, the Convex deployment and `ENABLE_INTERNAL_TOOLS`. Browse stored data with `npx convex dashboard`.

Deploy the working tree with `npx vercel deploy` (preview). Convex functions are not deployed by Vercel builds; `npm run convex` pushes them.

## Routes

English is served without a prefix and Spanish under `/es` (`/get-started` and `/es/get-started`). Internally every page still lives under `app/[lang]`; `src/proxy.ts` rewrites unprefixed URLs to `/en/…` and permanently redirects old `/en/…` links to the unprefixed URL. Build links with `localizedPath(locale, path)` from `src/lib/i18n/config.ts`.

When a visitor arrives at an unprefixed URL from outside the site, the saved choice (`NEXT_LOCALE` cookie, or the signed-in user's saved language) and then the browser language can send them to `/es`. Links inside the site always keep the language in their URL.

| Path (English · Spanish) | |
| --- | --- |
| `/` · `/es` | Homepage — mechanism, benefits, comparison, process, safety information |
| `/get-started` · `/es/get-started` | Questionnaire (SHIM / IIEF-5 scoring) and result |
| `/sign-in`, `/sign-up` · `/es/sign-in`, `/es/sign-up` | Clerk — email, Google, Apple, Facebook, X |
| `/account` · `/es/account` | Patient dashboard (signed in only), with the QUINT plan card and Stripe checkout |
| `/internal` · `/es/internal` | QA console: every result, the questionnaire and the dashboard with mock data. Available in `next dev`; production builds need `ENABLE_INTERNAL_TOOLS=true` |

## How data flows

- Questionnaire answers are scored in `src/lib/assessment.ts`, shared by the browser and Convex (the server recomputes the score).
- Signed-out submissions are stored anonymously with a hashed one-time claim token; the token stays in the browser and `SessionSync` attaches the assessment to the account after sign-up or sign-in.
- Clerk session tokens carry `aud: "convex"` plus `name`/`email`/`picture` claims (instance config), which Convex verifies via `convex/auth.config.ts`.

## Payments (Stripe)

The account page shows a "Your QUINT plan" card, and a "Start QUINT now" button under the "Clinician review" step so patients don't have to wait for the review. When the patient's latest assessment suggests treatment, both offer a monthly subscription through hosted Stripe Checkout; afterwards they show the plan status and a "Manage billing" button that opens the Stripe billing portal (card, invoices, cancel at period end). Safety flags (nitrates, recent heart event, very low blood pressure) don't block payment: the patient is told a provider must confirm QUINT is safe before anything is prescribed (refund if not), and the session and subscription metadata carry `safetyFlags` and `providerReviewRequired=true` for the care team.

- **Env vars**: `STRIPE_SECRET_KEY` is the only one required. `STRIPE_PRICE_LOOKUP_KEY` overrides the default `quint_monthly`. Without a secret key the card says payments aren't set up, and the site still builds.
- **Price**: found by lookup key, so a new amount is a new Stripe price that takes over the same lookup key (transfer it in the dashboard), with no redeploy.
- **Where state lives**: Stripe is the source of truth for the plan. The Stripe customer id is stored in the Clerk user's private metadata (`stripeCustomerId`), never sent to the browser. Checkout and the portal are server actions in `src/app/[lang]/account/actions.ts`; eligibility is re-checked on the server from Convex.
- **Testing**: pay with `4242 4242 4242 4242`, any future expiry and any CVC.
- **Not built yet**: webhooks (fulfilment, failed-payment emails, syncing status into Convex) and refunds when a provider declines, which are done by hand in the Stripe dashboard for now. Preview deployments sit behind Vercel deployment protection, so a webhook endpoint there needs a protection-bypass secret.

## Support chat

A round chat button sits bottom-right on every page (not inside the internal console's preview frames) and opens a support assistant. It is the text layer of the Duplex Voice Lab phone agent (`duplex_voice_agent`, which is unchanged and still runs on its own): Claude Haiku 5.5 with a hand-off tool, rewritten for the FindRxNow site and without the phone, speech-to-text and text-to-speech.

- **Env vars**: `ANTHROPIC_API_KEY` turns it on. Without it the button isn't rendered and `/api/support-chat` answers 503, so it also has to be set on Vercel for the chat to appear there. `SUPPORT_AGENT_MODEL` (default `claude-haiku-5-5`) and `SUPPORT_AGENT_EFFORT` (default `medium`) override the model and effort.
- **Code**: the instructions are in `src/lib/support-agent/prompt.ts` and the tool loop in `agent.ts`. The endpoint is `src/app/api/support-chat/route.ts`, which streams newline-delimited JSON. The widget is `src/components/support/support-chat.tsx`.
- **What it knows**: the site's flows, plus the visitor's page, sign-in state, the live QUINT price and the support email (when set) with each message. It can't see accounts, assessments, orders or payments.
- **Live rep**: when the visitor asks for a person, or the agent can't help (order status, refunds, prescription questions, or a request it declines), it calls `transfer_to_human` and the panel shows "Contacting a live rep…". The chat keeps working while that shows. **Nothing is routed anywhere yet**: there is no rep desk, so the status stays until the visitor starts a new chat. Before launch, connect a real queue where `agent.ts` handles the tool call, or change the copy.
- **Not built yet**: rate limiting. The endpoint refuses requests from other sites' pages (Origin check) and caps message and conversation size, but a script can still call it. Add a per-IP limit before launch.
- Conversations live in the visitor's tab (sessionStorage) and survive navigation and a language switch. The server keeps nothing.

## Testing sign-up without real email

Dev Clerk instances accept any address containing `+clerk_test` (e.g. `jane+clerk_test@example.com`) with the verification code `424242`.
