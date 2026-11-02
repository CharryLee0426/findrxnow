"use client";

import { useI18n } from "@/components/providers/i18n-provider";
import { Check, CheckCircle, Lock, Package, Stethoscope } from "@/components/ui/icons";
import { PillButton } from "@/components/ui/pill-button";
import { BILLING, formatMoney, type OrderStatus } from "@/lib/billing";
import { format, formatDate } from "@/lib/i18n/format";

export type DashboardOrder = {
  status: OrderStatus;
  amount: number;
  currency: string;
  tax: number | null;
  receiptUrl: string | null;
  hostedInvoiceUrl: string | null;
  paidAt: number | null;
};

export type DashboardPayments = {
  visit: DashboardOrder | null;
  treatment: DashboardOrder | null;
  loading: boolean;
  /** Set when the patient just came back from Stripe Checkout. */
  returned: "success" | "cancelled" | null;
  starting: boolean;
  error: boolean;
  onPayVisit?: () => void;
};

const CHIP: Record<OrderStatus, string> = {
  paid: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  open: "bg-brand-50 text-brand-700 ring-brand-200",
  failed: "bg-rose-50 text-rose-700 ring-rose-200",
  expired: "bg-canvas text-muted ring-line",
  refunded: "bg-canvas text-ink-soft ring-line",
  void: "bg-canvas text-muted ring-line",
};

function StatusChip({ status }: { status: OrderStatus }) {
  const { t } = useI18n();
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${CHIP[status]}`}>
      {status === "paid" && <Check className="size-3" strokeWidth={3} />}
      {status === "pending" && <span className="size-1.5 rounded-full bg-amber-500 animate-blink" />}
      {t.account.payment.status[status]}
    </span>
  );
}

/** Patient-facing payment state: the clinician visit (Stripe Checkout) and, once approved, the treatment invoice. */
export function PaymentCard({ payments }: { payments: DashboardPayments }) {
  const { locale, t } = useI18n();
  const p = t.account.payment;
  const { visit, treatment, loading, returned, starting, error, onPayVisit } = payments;

  if (loading) {
    return <div className="h-64 animate-pulse rounded-[2rem] bg-white ring-1 ring-line" aria-hidden="true" />;
  }

  const visitPaid = visit?.status === "paid" || visit?.status === "refunded";
  const confirming = returned === "success" && !visitPaid;
  const canPay = !visitPaid && !confirming;
  const visitAmount = visit?.amount ?? BILLING.visit.amount;
  const currency = visit?.currency ?? BILLING.currency;

  return (
    <section className="rounded-[2rem] bg-white p-6 shadow-card ring-1 ring-line sm:p-7" aria-labelledby="payment-title">
      <h2 id="payment-title" className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted">
        {p.title}
      </h2>

      {(confirming || returned === "cancelled") && (
        <p
          role="status"
          className={`mt-4 rounded-2xl px-4 py-3 text-[13px] ring-1 ${
            confirming ? "bg-brand-50/70 text-brand-800 ring-brand-100" : "bg-canvas text-ink-soft ring-line"
          }`}
        >
          {confirming && <span className="mr-2 inline-block size-1.5 -translate-y-px rounded-full bg-brand-500 animate-blink" />}
          {confirming ? p.returnedSuccess : p.returnedCancelled}
        </p>
      )}

      <div className="mt-5 flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-canvas ring-1 ring-line">
          <Stethoscope className="size-[18px] text-ink-soft" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <p className="font-display text-[17px] font-bold tracking-tight text-ink">{p.visitLabel}</p>
            <p className="font-display text-[17px] font-extrabold tracking-tight text-ink">{formatMoney(visitAmount, locale, currency)}</p>
          </div>
          {visit && <div className="mt-1.5"><StatusChip status={visit.status} /></div>}
          {!visitPaid && <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">{p.visitBody}</p>}
          {visitPaid && visit && (
            <PaidLine order={visit} />
          )}
        </div>
      </div>

      {canPay && (
        <div className="mt-5">
          <PillButton onClick={onPayVisit} disabled={starting || !onPayVisit} className="w-full">
            {starting ? p.redirecting : format(p.pay, { amount: formatMoney(visitAmount, locale, currency) })}
          </PillButton>
          {error && (
            <p role="alert" className="mt-2 text-[12px] font-medium text-rose-600">
              {p.error}
            </p>
          )}
        </div>
      )}

      {treatment && (
        <div className="mt-5 flex items-start gap-3 border-t border-line pt-5">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-canvas ring-1 ring-line">
            <Package className="size-[18px] text-ink-soft" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <p className="font-display text-[17px] font-bold tracking-tight text-ink">{p.treatmentLabel}</p>
              <p className="font-display text-[17px] font-extrabold tracking-tight text-ink">
                {formatMoney(treatment.amount, locale, treatment.currency)}
              </p>
            </div>
            <div className="mt-1.5">
              <StatusChip status={treatment.status} />
            </div>
            {treatment.status === "paid" ? (
              <PaidLine order={treatment} />
            ) : (
              <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">{p.treatmentBody}</p>
            )}
            {treatment.hostedInvoiceUrl && (
              <a
                href={treatment.hostedInvoiceUrl}
                className="mt-3 inline-flex h-10 items-center rounded-full bg-ink px-5 text-[13px] font-semibold text-white transition-colors hover:bg-ink/85"
              >
                {p.payInvoice}
              </a>
            )}
          </div>
        </div>
      )}

      <p className="mt-5 flex items-start gap-2 text-[11.5px] leading-relaxed text-muted">
        <Lock className="mt-0.5 size-3.5 shrink-0" />
        {p.poweredBy}
      </p>
    </section>
  );
}

function PaidLine({ order }: { order: DashboardOrder }) {
  const { locale, t } = useI18n();
  const p = t.account.payment;
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-soft">
      <CheckCircle className="size-4 text-emerald-500" />
      {order.paidAt && format(p.paidOn, { date: formatDate(order.paidAt, locale) })}
      {order.tax ? <span className="text-muted">· {format(p.includesTax, { tax: formatMoney(order.tax, locale, order.currency) })}</span> : null}
      {order.receiptUrl && (
        <a href={order.receiptUrl} target="_blank" rel="noreferrer" className="font-semibold text-brand-600 hover:underline">
          {p.receipt}
        </a>
      )}
    </p>
  );
}
