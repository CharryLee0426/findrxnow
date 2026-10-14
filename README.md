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

## How data flows

- Questionnaire answers are scored in `src/lib/assessment.ts`, shared by the browser and Convex (the server recomputes the score).
- Signed-out submissions are stored anonymously with a hashed one-time claim token; the token stays in the browser and `SessionSync` attaches the assessment to the account after sign-up or sign-in.
- Clerk session tokens carry `aud: "convex"` plus `name`/`email`/`picture` claims (instance config), which Convex verifies via `convex/auth.config.ts`.

## Testing sign-up without real email

Dev Clerk instances accept any address containing `+clerk_test` (e.g. `jane+clerk_test@example.com`) with the verification code `424242`.
