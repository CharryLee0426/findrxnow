# FindRxNow — official website

Marketing site, ED questionnaire and patient dashboard for FindRxNow. Next.js 16 (App Router, Cache Components), Clerk for auth, Convex for data, English and Spanish.

## Environments

Everything still runs on development services:

- **Clerk**: development instance of the "Vigor" application (`pk_test_…` keys).
- **Convex**: dev deployment of the `findrxnow` project (team `charry-lee`), shared by local dev and Vercel. It needs `CLERK_JWT_ISSUER_DOMAIN` (the Clerk Frontend API URL), set with `npx convex env set`.
- **Vercel**: project `charrylees-projects/findrxnow`, connected to this GitHub repo. Production and Preview env vars hold the Clerk test keys, `NEXT_PUBLIC_CONVEX_URL` (the Convex dev deployment) and `ENABLE_INTERNAL_TOOLS=true`. Pages are `noindex` unless `ALLOW_INDEXING=true`.
- **Support email**: set `NEXT_PUBLIC_SUPPORT_EMAIL` to a confirmed, monitored inbox to show it in the footer and on the account page. While it is unset, no contact address is shown.

## Run locally

Two processes, in separate terminals:

```bash
npm run convex   # syncs convex/ to the Convex dev deployment and watches for changes
npm run dev      # Next.js on http://localhost:3000
```

`.env.local` (git-ignored) holds the Clerk keys, the Convex deployment and `ENABLE_INTERNAL_TOOLS`. Browse stored data with `npx convex dashboard`.

The homepage has a floating "Talk to our voice agent" button that opens the Duplex Voice Lab, a separate app (`duplex_voice_agent/server.py`), in a new tab. In `next dev` it points at http://localhost:7860. Set `VOICE_AGENT_URL` to point it elsewhere; production builds show the button only when it is set.

Deploy the working tree with `npx vercel deploy` (preview). Convex functions are not deployed by Vercel builds; `npm run convex` pushes them.

## Routes

English is served without a prefix and Spanish under `/es` (`/get-started` and `/es/get-started`). Internally every page still lives under `app/[lang]`; `src/proxy.ts` rewrites unprefixed URLs to `/en/…` and permanently redirects old `/en/…` links to the unprefixed URL. Build links with `localizedPath(locale, path)` from `src/lib/i18n/config.ts`.

When a visitor arrives at an unprefixed URL from outside the site, the saved choice (`NEXT_LOCALE` cookie, or the signed-in user's saved language) and then the browser language can send them to `/es`. Links inside the site always keep the language in their URL.

| Path (English · Spanish) | |
| --- | --- |
| `/` · `/es` | Homepage — mechanism, benefits, comparison, process, safety information |
| `/get-started` · `/es/get-started` | Questionnaire (SHIM / IIEF-5 scoring) and result |
| `/sign-in`, `/sign-up` · `/es/sign-in`, `/es/sign-up` | Clerk — email, Google, Apple, Facebook, X |
| `/account` · `/es/account` | Patient dashboard (signed in only) |
| `/internal` · `/es/internal` | QA console: every result, the questionnaire and the dashboard with mock data. Available in `next dev`; production builds need `ENABLE_INTERNAL_TOOLS=true` |
| `/internal/payments` | Staff payments console: onboard clinicians (Stripe Connect), pay review fees, invoice treatment. Same `ENABLE_INTERNAL_TOOLS` gate, plus the signed-in email must be in Convex `ADMIN_EMAILS` |

## How data flows

- Questionnaire answers are scored in `src/lib/assessment.ts`, shared by the browser and Convex (the server recomputes the score).
- Signed-out submissions are stored anonymously with a hashed one-time claim token; the token stays in the browser and `SessionSync` attaches the assessment to the account after sign-up or sign-in.
- Clerk session tokens carry `aud: "convex"` plus `name`/`email`/`picture` claims (instance config), which Convex verifies via `convex/auth.config.ts`.

## Payments (Stripe)

Stripe sandbox "findrxnow sandbox". The design follows Stripe's implementation planner:

1. **Visit fee — Payments.** The dashboard's payment card calls `stripe:createVisitCheckout` (Convex action) and redirects to Stripe-hosted Checkout. Fulfillment is driven by the webhook (`checkout.session.completed` / `async_payment_succeeded`), never by the return page; the card updates live when the order flips to `paid`.
2. **Clinician review fee — Connect.** Marketplace with *separate charges and transfers*. Clinicians are Accounts v2 recipients (Express Dashboard, platform-owned fees and losses) onboarded with Stripe's embedded components. Staff release the flat fee from the visit charge (`source_transaction`); FindRxNow keeps the difference. No `application_fee_amount`.
3. **Treatment — Invoicing.** After approval, staff send a Stripe invoice; the patient pays on the Hosted Invoice Page and `invoice.paid` marks it paid.
4. **Tax.** Product tax codes are set (`txcd_20060027` Medical Professional Services, `txcd_32020001` Prescription Drugs — confirm with your tax advisor). `automatic_tax` stays off until `STRIPE_AUTOMATIC_TAX=on`; turn that on only after adding a head office and registrations in Stripe Tax.

Prices, tax codes and the clinician fee are **placeholders** in `src/lib/billing.ts`. Keep health information out of Stripe: product names are generic and only contact details go on the Customer.

| Where | Variable | |
| --- | --- | --- |
| `.env.local` / Vercel | `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Embedded Connect components |
| `.env.local` | `STRIPE_SECRET_KEY` | Local scripts only; the app's Stripe calls run in Convex |
| Convex (`npx convex env set`) | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `ADMIN_EMAILS`, optional `STRIPE_AUTOMATIC_TAX=on` | |

`npx convex run stripe:setup` creates the Products/Prices (by lookup key) and the webhook endpoint `https://<deployment>.convex.site/stripe/webhook`, and prints the signing secret only when the endpoint is new. Run it once per Convex deployment and store that secret as `STRIPE_WEBHOOK_SECRET`.

Test with card `4242 4242 4242 4242`, any future expiry and CVC. Before onboarding clinicians, accept platform loss liability in the Stripe Dashboard (Settings → Connect → Platform profile); Stripe rejects recipient accounts until then.

## Testing sign-up without real email

Dev Clerk instances accept any address containing `+clerk_test` (e.g. `jane+clerk_test@example.com`) with the verification code `424242`.
