import Link from "next/link";
import { openBillingPortal, startCheckout } from "@/app/[lang]/account/actions";
import { CheckCircle, Lock } from "@/components/ui/icons";
import { getPlanState, type PlanSubscription } from "@/lib/billing";
import { localizedPath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { format } from "@/lib/i18n/format";
import { getQuintPrice, getStripe, isStripeTestMode } from "@/lib/stripe";
import { LocalDate } from "./local-date";
import { PlanSubmit } from "./plan-submit";

type Notice = "success" | "successReview" | "cancelled" | "already" | "ineligible" | "unavailable";
const QUERY_NOTICES = new Set<Notice>(["success", "cancelled", "already", "ineligible", "unavailable"]);

const CARD = "rounded-[2rem] bg-white p-6 shadow-card ring-1 ring-line sm:p-8";

function formatPrice(unitAmount: number, currency: string, locale: Locale) {
  return new Intl.NumberFormat(locale === "es" ? "es-US" : "en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: unitAmount % 100 === 0 ? 0 : 2,
  }).format(unitAmount / 100);
}

function MessageCard({ title, message }: { title: string; message: string }) {
  return (
    <section className={CARD} aria-labelledby="plan-title">
      <h2 id="plan-title" className="font-display text-xl font-extrabold tracking-tight text-ink">
        {title}
      </h2>
      <p className="mt-3 text-[15px] text-ink-soft">{message}</p>
    </section>
  );
}

/**
 * "Your QUINT plan" on the account page (server component, streamed in a Suspense boundary). Shows the monthly
 * price and the Stripe checkout button when the latest assessment qualifies, the plan status and billing portal
 * once subscribed, and the reason when a plan can't be started yet.
 */
export async function PlanCard({
  t,
  locale,
  searchParams,
}: {
  t: Dictionary;
  locale: Locale;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const b = t.billing;
  const query = await searchParams;
  const rawNotice = typeof query.checkout === "string" ? query.checkout : null;
  let notice: Notice | null = rawNotice && QUERY_NOTICES.has(rawNotice as Notice) ? (rawNotice as Notice) : null;

  let state: Awaited<ReturnType<typeof getPlanState>>;
  let price: Awaited<ReturnType<typeof getQuintPrice>> = null;
  try {
    [state, price] = await Promise.all([getPlanState(), getQuintPrice()]);
  } catch (error) {
    console.error("Plan card: could not load billing state", error);
    return <MessageCard title={b.title} message={b.loadError} />;
  }
  if (!state.configured) return <MessageCard title={b.title} message={b.notConfigured} />;

  // Only claim success when Stripe confirms this completed session belongs to this patient. If the latest
  // assessment changed after checkout opened (e.g. a new safety flag), say a provider will review it first.
  if (notice === "success") {
    const sessionId = typeof query.session_id === "string" ? query.session_id : null;
    const stripe = getStripe();
    const session =
      stripe && sessionId?.startsWith("cs_") ? await stripe.checkout.sessions.retrieve(sessionId).catch(() => null) : null;
    if (session?.status !== "complete" || session.client_reference_id !== state.userId) notice = null;
    else if (!state.eligibility.eligible || state.eligibility.assessmentId !== session.metadata?.assessmentId) {
      notice = "successReview";
    }
  }

  const subscription = state.subscription;
  const shownPrice =
    subscription?.unitAmount != null && subscription.currency
      ? formatPrice(subscription.unitAmount, subscription.currency, locale)
      : price
        ? formatPrice(price.unitAmount, price.currency, locale)
        : null;
  const amount = shownPrice ? format(b.perMonth, { price: shownPrice }) : null;

  // Starting a plan needs the current QUINT price; managing an existing plan doesn't.
  if (!subscription && (!price || !amount)) return <MessageCard title={b.title} message={b.notConfigured} />;

  return (
    <section className={CARD} aria-labelledby="plan-title">
      {notice ? (
        <p
          role="status"
          className={`mb-6 rounded-2xl px-4 py-3 text-[14px] font-medium ${
            notice === "success"
              ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
              : notice === "successReview"
                ? "bg-amber-50 text-amber-900 ring-1 ring-amber-200"
                : "bg-canvas text-ink-soft ring-1 ring-line"
          }`}
        >
          {b.notices[notice]}
        </p>
      ) : null}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="plan-title" className="font-display text-xl font-extrabold tracking-tight text-ink">
            {b.title}
          </h2>
          {amount ? <p className="mt-1 font-display text-[28px] font-extrabold tracking-[-0.03em] text-ink">{amount}</p> : null}
        </div>
        {subscription ? <StatusPill subscription={subscription} t={t} /> : null}
      </div>

      {subscription ? (
        <>
          {subscription.endsAt || subscription.renewsAt ? (
            <p className="mt-3 text-[15px] text-ink-soft">
              <LocalDate
                timestamp={(subscription.endsAt ?? subscription.renewsAt) as number}
                locale={locale}
                template={subscription.endsAt ? b.ends : b.renews}
              />
            </p>
          ) : null}
          <form action={openBillingPortal.bind(null, locale)} className="mt-6">
            <PlanSubmit variant="secondary" pendingLabel={b.managePending}>
              {b.manage}
            </PlanSubmit>
          </form>
        </>
      ) : state.eligibility.eligible ? (
        <>
          <ul className="mt-5 space-y-2.5">
            {b.includes.map((item) => (
              <li key={item} className="flex gap-3 text-[15px] text-ink-soft">
                <CheckCircle className="mt-0.5 size-[18px] shrink-0 text-brand-600" />
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-5 text-[14px] leading-relaxed text-muted">{b.chargeNote}</p>
          <form action={startCheckout.bind(null, locale)} className="mt-6">
            <PlanSubmit pendingLabel={b.pending}>
              {b.cta} · {amount}
            </PlanSubmit>
          </form>
          <p className="mt-4 flex items-center gap-2 text-[13px] text-muted">
            <Lock className="size-3.5" />
            {b.secure}
          </p>
          {isStripeTestMode() ? (
            <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-[13px] text-amber-900 ring-1 ring-amber-200">{b.testMode}</p>
          ) : null}
        </>
      ) : (
        <>
          <p className="mt-4 text-[15px] text-ink-soft">{b.ineligible[state.eligibility.reason]}</p>
          {state.eligibility.reason === "no-assessment" ? (
            <Link
              href={localizedPath(locale, "/get-started")}
              className="mt-5 inline-flex min-h-12 items-center rounded-full bg-gradient-to-b from-brand-500 to-brand-600 px-6 text-[15px] font-semibold text-white shadow-glow"
            >
              {t.account.takeAssessment}
            </Link>
          ) : null}
        </>
      )}
    </section>
  );
}

function StatusPill({ subscription, t }: { subscription: PlanSubscription; t: Dictionary }) {
  const s = t.billing.status;
  const healthy = subscription.status === "active" || subscription.status === "trialing";
  const label = healthy ? s.active : subscription.status === "incomplete" ? s.pendingPayment : s.attention;
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-[12px] font-bold ring-1 ${
        healthy ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-amber-50 text-amber-800 ring-amber-200"
      }`}
    >
      {label}
    </span>
  );
}

export function PlanCardSkeleton() {
  return <div className="h-[320px] animate-pulse rounded-[2rem] bg-white ring-1 ring-line" aria-hidden="true" />;
}
