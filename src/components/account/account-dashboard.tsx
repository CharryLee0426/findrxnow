"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import type { UserResource } from "@clerk/nextjs/types";
import { api } from "@convex/_generated/api";
import { useAction, useConvexAuth, useQuery } from "convex/react";
import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/components/providers/i18n-provider";
import { localizedPath } from "@/lib/i18n/config";
import { CURRENT_PROGRESS } from "@/lib/progress";
import { DashboardView, type DashboardProfile, type SignInProvider } from "./dashboard-view";
import type { DashboardPayments } from "./payment-card";

function signInProviders(user: UserResource): SignInProvider[] {
  const providers = new Set<SignInProvider>();
  for (const account of user.externalAccounts) {
    const provider = account.provider.replace(/^oauth_/, "");
    if (provider === "google" || provider === "apple" || provider === "facebook") providers.add(provider);
    if (provider === "x" || provider === "twitter") providers.add("x");
  }
  if (providers.size === 0 || user.passwordEnabled) providers.add("email");
  return [...providers];
}

export function AccountDashboard() {
  const { locale } = useI18n();
  const { user, isLoaded } = useUser();
  const { openUserProfile, signOut } = useClerk();
  const { isAuthenticated } = useConvexAuth();
  const assessment = useQuery(api.assessments.latestForMe, isAuthenticated ? {} : "skip");
  const payments = usePayments(isAuthenticated);

  if (!isLoaded || !user) return <DashboardSkeleton />;

  const profile: DashboardProfile = {
    fullName: user.fullName,
    firstName: user.firstName,
    email: user.primaryEmailAddress?.emailAddress ?? null,
    phone: user.primaryPhoneNumber?.phoneNumber ?? null,
    imageUrl: user.hasImage ? user.imageUrl : null,
    createdAt: user.createdAt ? user.createdAt.getTime() : null,
    providers: signInProviders(user),
    patientId: user.id,
  };

  return (
    <DashboardView
      profile={profile}
      assessment={assessment ?? null}
      assessmentLoading={!isAuthenticated || assessment === undefined}
      progress={CURRENT_PROGRESS}
      payments={payments}
      onManageAccount={() => openUserProfile()}
      onSignOut={() => signOut({ redirectUrl: localizedPath(locale) })}
    />
  );
}

/**
 * Live payment state. The order flips to "paid" when Convex processes Stripe's webhook, not when the patient lands
 * back here, so the card shows "confirming" until the reactive query updates.
 */
function usePayments(isAuthenticated: boolean): DashboardPayments {
  const { locale } = useI18n();
  const orders = useQuery(api.payments.mine, isAuthenticated ? {} : "skip");
  const createVisitCheckout = useAction(api.stripe.createVisitCheckout);
  const [returned, setReturned] = useState<DashboardPayments["returned"]>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState(false);

  // Read Stripe's ?checkout=success|cancelled once, then drop it from the URL so a reload doesn't repeat the banner.
  useEffect(() => {
    const url = new URL(window.location.href);
    const value = url.searchParams.get("checkout");
    if (value !== "success" && value !== "cancelled") return;
    url.searchParams.delete("checkout");
    window.history.replaceState(window.history.state, "", url);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of a browser-only value
    setReturned(value);
  }, []);

  const onPayVisit = useCallback(async () => {
    setStarting(true);
    setError(false);
    try {
      const { url } = await createVisitCheckout({ origin: window.location.origin, locale });
      window.location.assign(url);
    } catch (cause) {
      console.error(cause);
      setError(true);
      setStarting(false);
    }
  }, [createVisitCheckout, locale]);

  return {
    visit: orders?.visit ?? null,
    treatment: orders?.treatment ?? null,
    loading: !isAuthenticated || orders === undefined,
    returned,
    starting,
    error,
    onPayVisit,
  };
}

function DashboardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="h-11 w-72 rounded-2xl bg-white" />
      <div className="mt-3 h-5 w-56 rounded-xl bg-white" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="h-[520px] rounded-[2rem] bg-white" />
        <div className="h-[520px] rounded-[2rem] bg-white" />
      </div>
    </div>
  );
}
