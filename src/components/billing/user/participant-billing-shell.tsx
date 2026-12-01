"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  cancelParticipantOrderAction,
  checkoutParticipantOrderAction,
} from "@/app/actions/billing-user-actions";
import type { DashboardUserSummary } from "@/components/dashboard-shell";
import type {
  AdminOrderItem,
  AdminPaymentMethodItem,
  AdminPlanItem,
  ParticipantActiveSubData,
  UserBillingSubTab,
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
}: {
  activeSubTab?: UserBillingSubTab;
  isPremium: boolean;
  activeSubscription: ParticipantActiveSubData | null;
  userSummary: DashboardUserSummary;
  plans: AdminPlanItem[];
  methods: AdminPaymentMethodItem[];
  myOrders: AdminOrderItem[];
}) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const activeOngoingOrder =
    myOrders.find(
      (o) => o.status === "PENDING" || o.status === "WAITING_VERIFICATION",
    ) ?? null;

  async function runUserAction(
    fn: () => Promise<{ ok: boolean; message?: string; error?: string }>,
    redirectToOrdersOnSuccess = false,
  ): Promise<boolean> {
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
        return true;
      }
      setFeedback({
        type: "error",
        text: res.error || "Terjadi kesalahan saat memproses permintaan.",
      });
      return false;
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan.",
      });
      return false;
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="min-w-0 space-y-6">
      {/* Overlay Blur Loader Serasi dengan Global loading.tsx */}
      {isBusy && (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="fixed inset-0 z-[80] flex min-h-screen flex-col items-center justify-center bg-white/70 px-4 backdrop-blur-md transition-all"
        >
          <div
            aria-hidden="true"
            className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-[#072c4d]"
          />
          <p className="mt-4 text-sm font-semibold text-[#072c4d]">
            Memuat halaman...
          </p>
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="alert"
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-bold shadow-2xs ${
            feedback.type === "success"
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
          plans={plans}
          methods={methods}
          activeOngoingOrder={activeOngoingOrder}
          onCheckoutOrder={(payload) =>
            runUserAction(
              () => checkoutParticipantOrderAction(payload),
              true,
            )
          }
        />
      )}

      {activeSubTab === "aktif" && (
        <UserSubPaketAktif
          isPremium={isPremium}
          activeSubscription={activeSubscription}
          userSummary={userSummary}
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

