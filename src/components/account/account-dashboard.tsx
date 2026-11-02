"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import type { UserResource } from "@clerk/nextjs/types";
import { api } from "@convex/_generated/api";
import { useConvexAuth, useQuery } from "convex/react";
import type { ReactNode } from "react";
import { useI18n } from "@/components/providers/i18n-provider";
import { localizedPath } from "@/lib/i18n/config";
import { CURRENT_PROGRESS } from "@/lib/progress";
import { DashboardView, type DashboardProfile, type SignInProvider } from "./dashboard-view";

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

/** `plan` (the plan card) and `reviewAction` (start the plan from the review step) are server-rendered slots. */
export function AccountDashboard({ plan, reviewAction }: { plan?: ReactNode; reviewAction?: ReactNode }) {
  const { locale } = useI18n();
  const { user, isLoaded } = useUser();
  const { openUserProfile, signOut } = useClerk();
  const { isAuthenticated } = useConvexAuth();
  const assessment = useQuery(api.assessments.latestForMe, isAuthenticated ? {} : "skip");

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
      onManageAccount={() => openUserProfile()}
      onSignOut={() => signOut({ redirectUrl: localizedPath(locale) })}
      plan={plan}
      reviewAction={reviewAction}
    />
  );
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
