import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAuthUser } from "@/lib/auth-guard";
import {
  loadAdminBillingData,
  loadParticipantBillingData,
} from "@/lib/billing-server-data";
import { AdminBillingShell } from "@/components/billing/admin-billing-shell";
import { ParticipantBillingShell } from "@/components/billing/user/participant-billing-shell";
import type {
  BillingSubTab,
  UserBillingSubTab,
} from "@/components/billing/billing-types";

export const metadata: Metadata = {
  title: "Billing & Paket | ABDI Institute",
};

export const dynamic = "force-dynamic";

const VALID_ADMIN_SUB_TABS: BillingSubTab[] = [
  "verifikasi",
  "paket",
  "rekening",
  "beri-paket",
];

const VALID_USER_SUB_TABS: UserBillingSubTab[] = [
  "pilihan",
  "aktif",
  "invoice",
];

export default async function BillingSubRoutePage({
  params,
  searchParams,
}: {
  params: Promise<{ sub: string }>;
  searchParams: Promise<{ claim?: string }>;
}) {
  const user = await requireAuthUser();
  const { sub } = await params;
  const { claim } = await searchParams;
  const cleanSub = sub.trim().toLowerCase();

  if (user.role === "ADMIN") {
    if (!VALID_ADMIN_SUB_TABS.includes(cleanSub as BillingSubTab)) {
      redirect("/dashboard/billing");
    }
    const data = await loadAdminBillingData();
    return (
      <AdminBillingShell activeSubTab={cleanSub as BillingSubTab} {...data} />
    );
  }

  if (!VALID_USER_SUB_TABS.includes(cleanSub as UserBillingSubTab)) {
    redirect("/dashboard/billing");
  }
  const userData = await loadParticipantBillingData(user);
  return (
    <ParticipantBillingShell
      activeSubTab={cleanSub as UserBillingSubTab}
      initialClaimPlanId={claim?.trim() || ""}
      {...userData}
    />
  );
}
