"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  cancelParticipantOrderAction,
  reuploadParticipantProofAction,
  submitParticipantOrderWithProofAction,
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

const USER_SUB_TITLES: Record<UserBillingSubTab, string> = {
  pilihan: "Pilihan Paket",
  aktif: "Paket Aktif Saya",
  invoice: "Riwayat Invoice",
};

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

  const waitingOrder =
    myOrders.find((o) => o.status === "WAITING_VERIFICATION") ?? null;

  async function runUserAction(
    fn: () => Promise<{ ok: boolean; message?: string; error?: string }>,
    redirectToInvoiceOnSuccess = false,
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
        if (redirectToInvoiceOnSuccess) {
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
    <div className="space-y-6">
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

      {/* Breadcrumb (< Dashboard / Billing & Paket / Sub-Bab) */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-600"
      >
        <Link
          href="/dashboard"
          title="Kembali ke Dashboard"
          aria-label="Kembali ke Dashboard"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:border-[#072c4d] hover:bg-sky-50 hover:text-[#072c4d]"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 19l-7-7 7-7"
            />
          </svg>
        </Link>

        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 shadow-2xs">
          <Link
            href="/dashboard"
            className="text-slate-500 transition hover:text-[#072c4d]"
          >
            Dashboard
          </Link>
          <span aria-hidden="true" className="text-slate-300">
            /
          </span>
          <Link
            href="/dashboard/billing"
            className="text-slate-500 transition hover:text-[#072c4d]"
          >
            Billing &amp; Paket
          </Link>
          <span aria-hidden="true" className="text-slate-300">
            /
          </span>
          <span className="font-extrabold text-[#072c4d]">
            {USER_SUB_TITLES[activeSubTab]}
          </span>
        </div>
      </nav>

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
          waitingOrder={waitingOrder}
          onSubmitOrderWithProof={(payload) =>
            runUserAction(
              () => submitParticipantOrderWithProofAction(payload),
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
          onReuploadProof={(payload) =>
            runUserAction(() => reuploadParticipantProofAction(payload))
          }
          onCancelOrder={async (orderId) => {
            await runUserAction(() => cancelParticipantOrderAction({ orderId }));
          }}
        />
      )}
    </div>
  );
}
