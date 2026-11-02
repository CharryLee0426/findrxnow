"use client";

import { SignInButton, useUser } from "@clerk/nextjs";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { loadConnectAndInitialize } from "@stripe/connect-js";
import { ConnectAccountOnboarding, ConnectComponentsProvider, ConnectNotificationBanner, ConnectPayouts } from "@stripe/react-connect-js";
import { useAction, useConvexAuth, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { ConvexError } from "convex/values";
import { useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { Logo } from "@/components/site/logo";
import { BILLING, formatMoney } from "@/lib/billing";
import { formatDate } from "@/lib/i18n/format";

/**
 * Staff console for the money side of a visit (English only; never shown to patients):
 * 1. Onboard clinicians as Stripe connected accounts (embedded onboarding, Accounts v2 recipients).
 * 2. After a review, release the clinician's flat fee from the patient's visit payment (separate charges and transfers).
 * 3. If treatment is approved, send the patient a Stripe invoice for the shipment (Hosted Invoice Page).
 */
export function PaymentsConsole() {
  const { isSignedIn, isLoaded } = useUser();
  const { isAuthenticated } = useConvexAuth();
  const admin = useQuery(api.payments.amIAdmin, isAuthenticated ? {} : "skip");

  let body: ReactNode;
  if (!isLoaded || (isSignedIn && admin === undefined)) body = <p className="text-sm text-muted">Loading…</p>;
  else if (!isSignedIn)
    body = (
      <Notice>
        Sign in with a staff account to continue.{" "}
        <SignInButton mode="modal">
          <button type="button" className="font-semibold text-brand-600 hover:underline">
            Sign in
          </button>
        </SignInButton>
      </Notice>
    );
  else if (!admin) body = <Notice>Your account isn&apos;t a payments admin. Add its email to ADMIN_EMAILS in the Convex environment.</Notice>;
  else body = <AdminConsole />;

  return (
    <div className="min-h-[100svh] bg-canvas">
      <div className="bg-amber-400 px-4 py-1.5 text-center text-[12px] font-bold text-ink">Internal payments console — staff only, test mode</div>
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-5 sm:px-8">
          <Logo locale="en" />
          <span className="text-[13px] font-semibold text-muted">Payments</span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-8 px-5 py-10 sm:px-8">{body}</main>
    </div>
  );
}

function AdminConsole() {
  const overview = useQuery(api.payments.adminOverview);
  const [onboarding, setOnboarding] = useState<Id<"clinicians"> | null>(null);
  if (!overview) return <p className="text-sm text-muted">Loading…</p>;
  const activeClinicians = overview.clinicians.filter((c) => c.transfersStatus === "active");

  return (
    <>
      <Panel
        title="Clinicians"
        subtitle="Stripe connected accounts (Express Dashboard). They receive the review fee once onboarding is complete."
      >
        <NewClinicianForm />
        {overview.clinicians.length === 0 ? (
          <p className="mt-4 text-[13px] text-muted">No clinicians yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {overview.clinicians.map((clinician) => (
              <ClinicianRow key={clinician._id} clinician={clinician} onOnboard={() => setOnboarding(clinician._id)} />
            ))}
          </ul>
        )}
        {onboarding && <EmbeddedOnboarding clinicianId={onboarding} onClose={() => setOnboarding(null)} />}
      </Panel>

      <Panel
        title="Orders"
        subtitle={`Visit payments fund a ${formatMoney(BILLING.clinicianReviewFee, "en")} clinician review fee; FindRxNow keeps the rest. Treatment is invoiced after approval.`}
      >
        {overview.orders.length === 0 ? (
          <p className="text-[13px] text-muted">No orders yet.</p>
        ) : (
          <div className="-mx-2 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[13px]">
              <thead className="text-[11px] uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-2 py-2 font-semibold">Patient</th>
                  <th className="px-2 py-2 font-semibold">Item</th>
                  <th className="px-2 py-2 font-semibold">Amount</th>
                  <th className="px-2 py-2 font-semibold">Status</th>
                  <th className="px-2 py-2 font-semibold">Clinician payout</th>
                  <th className="px-2 py-2 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {overview.orders.map((order) => (
                  <OrderRow
                    key={order._id}
                    order={order}
                    clinicians={activeClinicians}
                    treatmentSent={overview.orders.some((o) => o.item === "treatment" && o.userId === order.userId && o.status !== "void")}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}

type Overview = FunctionReturnType<typeof api.payments.adminOverview>;
type Clinician = Overview["clinicians"][number];
type Order = Overview["orders"][number];

function NewClinicianForm() {
  const createClinician = useAction(api.stripe.createClinician);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const { busy, error, run } = useRunner();

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    await run(async () => {
      await createClinician({ name, email });
      setName("");
      setEmail("");
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-3">
      <Field label="Name" value={name} onChange={setName} placeholder="Dr. Jane Rivera" />
      <Field label="Email" value={email} onChange={setEmail} placeholder="jane@clinic.example" type="email" />
      <ActionButton type="submit" busy={busy} disabled={!name.trim() || !email.trim()}>
        Add clinician
      </ActionButton>
      {error && <ErrorText>{error}</ErrorText>}
    </form>
  );
}

function ClinicianRow({ clinician, onOnboard }: { clinician: Clinician; onOnboard: () => void }) {
  const refresh = useAction(api.stripe.refreshClinician);
  const dashboardLink = useAction(api.stripe.clinicianDashboardLink);
  const { busy, error, run } = useRunner();
  const active = clinician.transfersStatus === "active";

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
      <div className="min-w-48 flex-1">
        <p className="font-semibold text-ink">{clinician.name}</p>
        <p className="text-[12px] text-muted">
          {clinician.email} · <span className="font-mono">{clinician.stripeAccountId}</span>
        </p>
      </div>
      <StatusPill tone={active ? "good" : "warn"}>{active ? "Can receive payouts" : `Transfers: ${clinician.transfersStatus}`}</StatusPill>
      <div className="flex flex-wrap gap-2">
        <ActionButton variant="light" onClick={onOnboard}>
          {active ? "Account & payouts" : "Onboard"}
        </ActionButton>
        <ActionButton variant="light" busy={busy} onClick={() => run(() => refresh({ clinicianId: clinician._id }))}>
          Refresh
        </ActionButton>
        {active && (
          <ActionButton
            variant="light"
            busy={busy}
            onClick={() => run(async () => window.open(await dashboardLink({ clinicianId: clinician._id }), "_blank", "noopener"))}
          >
            Express Dashboard
          </ActionButton>
        )}
      </div>
      {error && <ErrorText>{error}</ErrorText>}
    </li>
  );
}

/** Stripe's embedded onboarding, notification banner and payouts for one clinician. */
function EmbeddedOnboarding({ clinicianId, onClose }: { clinicianId: Id<"clinicians">; onClose: () => void }) {
  const createSession = useAction(api.stripe.clinicianAccountSession);
  const refresh = useAction(api.stripe.refreshClinician);
  const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  const [connect] = useState(() =>
    publishableKey
      ? loadConnectAndInitialize({
          publishableKey,
          fetchClientSecret: () => createSession({ clinicianId }),
          appearance: { variables: { colorPrimary: "#2f5bff", borderRadius: "12px", fontFamily: "inherit" } },
        })
      : null,
  );

  return (
    <div className="mt-6 rounded-3xl bg-canvas p-5 ring-1 ring-line">
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="font-display text-base font-bold text-ink">Clinician onboarding</p>
        <ActionButton variant="light" onClick={onClose}>
          Close
        </ActionButton>
      </div>
      {!connect ? (
        <ErrorText>NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY is not set.</ErrorText>
      ) : (
        <ConnectComponentsProvider connectInstance={connect}>
          <div className="space-y-6">
            <ConnectNotificationBanner />
            <ConnectAccountOnboarding
              onExit={() => {
                void refresh({ clinicianId });
                onClose();
              }}
            />
            <ConnectPayouts />
          </div>
        </ConnectComponentsProvider>
      )}
    </div>
  );
}

function OrderRow({ order, clinicians, treatmentSent }: { order: Order; clinicians: Clinician[]; treatmentSent: boolean }) {
  const releaseFee = useAction(api.stripe.releaseClinicianFee);
  const sendInvoice = useAction(api.stripe.sendTreatmentInvoice);
  const [clinicianId, setClinicianId] = useState<Id<"clinicians"> | "">("");
  const { busy, error, run } = useRunner();
  const paidVisit = order.item === "visit" && order.status === "paid";

  return (
    <tr className="align-top">
      <td className="px-2 py-3">
        <p className="font-medium text-ink">{order.patient}</p>
        <p className="text-[11px] text-muted">{formatDate(order.createdAt, "en")}</p>
      </td>
      <td className="px-2 py-3 capitalize">{order.item}</td>
      <td className="px-2 py-3 font-semibold">{formatMoney(order.amount, "en", order.currency)}</td>
      <td className="px-2 py-3">
        <StatusPill tone={order.status === "paid" ? "good" : order.status === "open" || order.status === "pending" ? "warn" : "muted"}>
          {order.status}
        </StatusPill>
        {order.receiptUrl && (
          <a href={order.receiptUrl} target="_blank" rel="noreferrer" className="ml-2 text-[12px] font-semibold text-brand-600 hover:underline">
            Receipt
          </a>
        )}
        {order.item === "treatment" && order.hostedInvoiceUrl && (
          <a href={order.hostedInvoiceUrl} target="_blank" rel="noreferrer" className="ml-2 text-[12px] font-semibold text-brand-600 hover:underline">
            Invoice
          </a>
        )}
      </td>
      <td className="px-2 py-3">
        {order.transferId ? (
          <span>
            {formatMoney(order.transferAmount ?? 0, "en", order.currency)} to {order.clinician}
            <span className="block font-mono text-[11px] text-muted">{order.transferId}</span>
          </span>
        ) : paidVisit ? (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={clinicianId}
              onChange={(event) => setClinicianId(event.target.value as Id<"clinicians">)}
              className="h-9 rounded-full bg-white px-3 text-[12px] ring-1 ring-line"
              aria-label="Reviewing clinician"
            >
              <option value="">{clinicians.length ? "Reviewing clinician…" : "No onboarded clinicians"}</option>
              {clinicians.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
            <ActionButton
              busy={busy}
              disabled={!clinicianId}
              onClick={() => clinicianId && run(() => releaseFee({ orderId: order._id, clinicianId }))}
            >
              Pay {formatMoney(BILLING.clinicianReviewFee, "en")}
            </ActionButton>
          </div>
        ) : (
          <span className="text-muted">—</span>
        )}
      </td>
      <td className="px-2 py-3">
        {paidVisit && !treatmentSent ? (
          <ActionButton variant="light" busy={busy} onClick={() => run(() => sendInvoice({ visitOrderId: order._id }))}>
            Approve &amp; invoice treatment
          </ActionButton>
        ) : (
          <span className="text-muted">—</span>
        )}
        {error && <ErrorText>{error}</ErrorText>}
      </td>
    </tr>
  );
}

/* ───────────────────────── Small building blocks ───────────────────────── */

function useRunner() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(task: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (cause) {
      setError(cause instanceof ConvexError ? String(cause.data) : cause instanceof Error ? cause.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run };
}

function Panel({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <section className="rounded-[2rem] bg-white p-6 shadow-card ring-1 ring-line sm:p-8">
      <h2 className="font-display text-xl font-extrabold tracking-tight text-ink">{title}</h2>
      <p className="mt-1 text-[13px] text-ink-soft">{subtitle}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl bg-white px-5 py-4 text-[14px] text-ink ring-1 ring-line">{children}</p>;
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  type?: string;
}) {
  return (
    <label className="flex min-w-56 flex-1 flex-col gap-1.5 text-[12px] font-medium text-muted">
      {label}
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-10 rounded-full bg-canvas px-4 text-[14px] text-ink ring-1 ring-line outline-none focus:ring-2 focus:ring-brand-400"
      />
    </label>
  );
}

function ActionButton({
  children,
  busy = false,
  variant = "dark",
  type = "button",
  ...props
}: { children: ReactNode; busy?: boolean; variant?: "dark" | "light" } & Omit<ComponentProps<"button">, "children">) {
  const surface = variant === "dark" ? "bg-ink text-white hover:bg-ink/85" : "bg-white text-ink ring-1 ring-line hover:bg-canvas";
  return (
    <button
      type={type}
      {...props}
      disabled={busy || props.disabled}
      className={`inline-flex h-9 items-center whitespace-nowrap rounded-full px-4 text-[12px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${surface}`}
    >
      {busy ? "Working…" : children}
    </button>
  );
}

function StatusPill({ tone, children }: { tone: "good" | "warn" | "muted"; children: ReactNode }) {
  const styles = {
    good: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    warn: "bg-amber-50 text-amber-700 ring-amber-200",
    muted: "bg-canvas text-muted ring-line",
  };
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ring-1 ${styles[tone]}`}>{children}</span>;
}

function ErrorText({ children }: { children: ReactNode }) {
  return <p className="mt-1 w-full text-[12px] font-medium text-rose-600">{children}</p>;
}
