import type { Metadata } from "next";
import { requireAuthUser } from "@/lib/auth-guard";
import {
  loadAdminBillingData,
  loadParticipantBillingData,
} from "@/lib/billing-server-data";
import { AdminBillingShell } from "@/components/billing/admin-billing-shell";
import { ParticipantBillingShell } from "@/components/billing/user/participant-billing-shell";

export const metadata: Metadata = {
  title: "Billing & Paket | ABDI Institute",
  description:
    "Kelola pilihan paket langganan Pro, klaim tryout gratis, status paket aktif, dan riwayat invoice resmi ABDI Institute.",
};

export const dynamic = "force-dynamic";

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ claim?: string }>;
}) {
  const user = await requireAuthUser();
  const { claim } = await searchParams;

  if (user.role === "ADMIN") {
    const data = await loadAdminBillingData();
    return <AdminBillingShell activeSubTab="verifikasi" {...data} />;
  }

  const userData = await loadParticipantBillingData(user);
  return (
    <ParticipantBillingShell
      activeSubTab="pilihan"
      initialClaimPlanId={claim?.trim() || ""}
      {...userData}
    />
  );
}
