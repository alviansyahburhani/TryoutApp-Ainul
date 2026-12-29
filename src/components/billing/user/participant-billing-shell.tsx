"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BrandLoadingOverlay } from "@/components/brand-loading-overlay";
import {
  cancelParticipantOrderAction,
  checkoutParticipantOrderAction,
  claimFreeConditionalPlanAction,
} from "@/app/actions/billing-user-actions";
import type { DashboardUserSummary } from "@/components/dashboard-shell";
import {
  isLifetimeDate,
  isLifetimeDuration,
  type AdminOrderItem,
  type AdminPaymentMethodItem,
  type AdminPlanItem,
  type ParticipantActiveSubData,
  type UserBillingSubTab,
} from "@/components/billing/billing-types";
import { UserSubPilihanPaket } from "@/components/billing/user/user-sub-pilihan-paket";
import { UserSubPaketAktif } from "@/components/billing/user/user-sub-paket-aktif";
import { UserSubRiwayatInvoice } from "@/components/billing/user/user-sub-riwayat-invoice";

export function ParticipantBillingShell({
  activeSubTab = "pilihan",
  isPremium,
  activeSubscription,
  userSummary,
  plans,
  methods,
  myOrders,
  activeFreePlanIds = [],
  activeFreeClaimPlans,
  initialClaimPlanId = "",
}: {
  activeSubTab?: UserBillingSubTab;
  isPremium: boolean;
  activeSubscription: ParticipantActiveSubData | null;
  userSummary: DashboardUserSummary;
  plans: AdminPlanItem[];
  methods: AdminPaymentMethodItem[];
  myOrders: AdminOrderItem[];
  activeFreePlanIds?: string[];
  activeFreeClaimPlans?: AdminPlanItem[];
  initialClaimPlanId?: string;
}) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Hanya pesanan Paket Pro berbayar (totalAmount > 0) yang menahan checkout Pro baru
  const activeOngoingProOrder =
    myOrders.find(
      (o) =>
        o.totalAmount > 0 &&
        (o.status === "PENDING" || o.status === "WAITING_VERIFICATION"),
    ) ?? null;

  const waitingFreePlanIds = myOrders
    .filter(
      (o) =>
        o.totalAmount === 0 &&
        o.status === "WAITING_VERIFICATION" &&
        Boolean(o.planId),
    )
    .map((o) => o.planId);

  async function runUserAction(
    fn: () => Promise<{ ok: boolean; message?: string; error?: string }>,
    redirectToOrdersOnSuccess = false,
  ): Promise<{ ok: boolean; message?: string; error?: string }> {
    setFeedback(null);
    setIsBusy(true);
    try {
      const res = await fn();
      if (res.ok) {
        setFeedback({
          type: "success",
          text: res.message || "Berhasil diproses.",
        });
        if (redirectToOrdersOnSuccess) {
          router.push("/dashboard/billing/invoice");
        }
        router.refresh();
        return { ok: true, message: res.message };
      }
      const errText =
        res.error || "Terjadi kesalahan saat memproses permintaan.";
      setFeedback({
        type: "error",
        text: errText,
      });
      return { ok: false, error: errText };
    } catch {
      const netErr =
        "Koneksi ke server terputus saat memproses permintaan. Periksa jaringan Anda lalu coba lagi.";
      setFeedback({
        type: "error",
        text: netErr,
      });
      return { ok: false, error: netErr };
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="min-w-0 space-y-6">
      {/* Overlay Blur Loader dengan Logo Utama */}
      {isBusy && <BrandLoadingOverlay />}

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="alert"
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-bold shadow-2xs ${feedback.type === "success"
            ? "border-emerald-300 bg-emerald-50 text-emerald-900"
            : "border-red-300 bg-red-50 text-red-900"
            }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="cursor-pointer rounded-lg px-2 py-1 text-xs font-extrabold hover:bg-black/5"
          >
            ✕
          </button>
        </div>
      )}

      {/* Render Sub-Bab yang Sedang Aktif */}
      {activeSubTab === "pilihan" && (
        <UserSubPilihanPaket
          isPremium={isPremium}
          isLifetimePro={Boolean(
            activeSubscription &&
            (isLifetimeDuration(activeSubscription.durationDays) ||
              isLifetimeDate(activeSubscription.endsAtIso)),
          )}
          userSummary={userSummary}
          plans={plans}
          methods={methods}
          activeOngoingOrder={activeOngoingProOrder}
          activeFreePlanIds={activeFreePlanIds}
          waitingFreePlanIds={waitingFreePlanIds}
          initialClaimPlanId={initialClaimPlanId}
          onCheckoutOrder={(payload) =>
            runUserAction(
              () => checkoutParticipantOrderAction(payload),
              true,
            )
          }
          onClaimFreePlan={(payload) =>
            runUserAction(
              () => claimFreeConditionalPlanAction(payload),
              false,
            )
          }
        />
      )}

      {activeSubTab === "aktif" && (
        <UserSubPaketAktif
          isPremium={isPremium}
          activeSubscription={activeSubscription}
          userSummary={userSummary}
          activeFreePlans={
            activeFreeClaimPlans ??
            plans.filter(
              (p) => !p.coversAll && activeFreePlanIds.includes(p.id),
            )
          }
        />
      )}

      {activeSubTab === "invoice" && (
        <UserSubRiwayatInvoice
          orders={myOrders}
          onCancelOrder={async (orderId) => {
            await runUserAction(() => cancelParticipantOrderAction({ orderId }));
          }}
        />
      )}
    </div>
  );
}
