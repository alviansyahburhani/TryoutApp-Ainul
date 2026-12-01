"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  approveOrderAction,
  deletePaymentMethodAction,
  deletePlanAction,
  grantPlanDirectlyByAdminAction,
  rejectOrderAction,
  savePaymentMethodAction,
  savePlanAction,
  togglePaymentMethodActiveAction,
  togglePlanActiveAction,
} from "@/app/actions/billing-admin-actions";
import {
  createClientIdempotencyKey,
  formatRupiah,
  type AdminOrderItem,
  type AdminPaymentMethodItem,
  type AdminPlanItem,
  type BillingSubTab,
  type BillingSummaryStats,
  type ParticipantOptionItem,
} from "@/components/billing/billing-types";
import { SubVerifikasiOrders } from "@/components/billing/sub-verifikasi-orders";
import { SubKelolaPaket } from "@/components/billing/sub-kelola-paket";
import { SubRekeningQris } from "@/components/billing/sub-rekening-qris";
import { SubBeriPaket } from "@/components/billing/sub-beri-paket";

const SUB_TAB_TITLES: Record<BillingSubTab, string> = {
  verifikasi: "Verifikasi & Invoice",
  paket: "Paket Langganan",
  rekening: "Rekening & QRIS",
  "beri-paket": "Beri Paket Langsung",
};

export function AdminBillingShell({
  activeSubTab = "verifikasi",
  summary,
  orders,
  plans,
  methods,
  participants,
}: {
  activeSubTab?: BillingSubTab;
  summary: BillingSummaryStats;
  orders: AdminOrderItem[];
  plans: AdminPlanItem[];
  methods: AdminPaymentMethodItem[];
  participants: ParticipantOptionItem[];
}) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function executeBillingAction(
    fn: () => Promise<{ ok: boolean; message?: string; error?: string }>,
  ): Promise<boolean> {
    setFeedback(null);
    setIsBusy(true);
    try {
      const res = await fn();
      if (res.ok) {
        setFeedback({
          type: "success",
          text: res.message || "Perubahan berhasil disimpan.",
        });
        router.refresh();
        return true;
      }
      setFeedback({
        type: "error",
        text: res.error || "Gagal memproses permintaan.",
      });
      return false;
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat memproses aksi.",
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

      {/* Breadcrumb (< Dashboard / Verifikasi Billing / Sub-Bab) */}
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
            Verifikasi Billing
          </Link>
          <span aria-hidden="true" className="text-slate-300">
            /
          </span>
          <span className="font-extrabold text-[#072c4d]">
            {SUB_TAB_TITLES[activeSubTab]}
          </span>
        </div>
      </nav>

      {/* 4 Kartu Ringkasan Real-Time (Ditampilkan pada Sub-Bab Utama Verifikasi & Invoice) */}
      {activeSubTab === "verifikasi" && (
        <section
          aria-label="Ringkasan statistik billing"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <div className="rounded-2xl border border-amber-200/90 bg-gradient-to-br from-white to-amber-50/50 p-5 shadow-2xs">
            <p className="text-xs font-bold tracking-wide text-amber-900 uppercase">
              Menunggu Verifikasi
            </p>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {summary.waitingVerificationCount}{" "}
              <span className="text-sm font-bold text-amber-800">
                Bukti Bayar
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Siap dicek &amp; diterbitkan invoice
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200/90 bg-gradient-to-br from-white to-emerald-50/40 p-5 shadow-2xs">
            <p className="text-xs font-bold tracking-wide text-emerald-900 uppercase">
              Total Invoice Lunas
            </p>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {summary.paidOrdersCount}{" "}
              <span className="text-sm font-bold text-emerald-800">Invoice</span>
            </p>
            <p className="mt-1 text-xs font-semibold text-emerald-800">
              Akumulasi: {formatRupiah(summary.totalRevenuePaid)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
            <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">
              Paket Langganan Aktif
            </p>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {summary.activePlansCount}{" "}
              <span className="text-sm font-bold text-slate-500">Paket</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Tersedia untuk peserta &amp; pemberian admin
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
            <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">
              Rekening &amp; QRIS Aktif
            </p>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {summary.activeMethodsCount}{" "}
              <span className="text-sm font-bold text-slate-500">Metode</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Tujuan pembayaran manual peserta
            </p>
          </div>
        </section>
      )}

      {/* Notifikasi Feedback Aksi Admin */}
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

      {/* ==================== RENDER HANYA SUB-BAB YANG SEDANG AKTIF ==================== */}
      {activeSubTab === "verifikasi" && (
        <SubVerifikasiOrders
          orders={orders}
          onSwitchToGrantTab={() =>
            router.push("/dashboard/billing/beri-paket")
          }
          onApproveOrder={async (orderId) => {
            await executeBillingAction(() =>
              approveOrderAction({
                orderId,
                idempotencyKey: createClientIdempotencyKey(),
              }),
            );
          }}
          onRejectOrder={async (orderId, reason) => {
            await executeBillingAction(() =>
              rejectOrderAction({ orderId, reason }),
            );
          }}
        />
      )}

      {activeSubTab === "paket" && (
        <SubKelolaPaket
          plans={plans}
          onSavePlan={(payload) =>
            executeBillingAction(() => savePlanAction(payload))
          }
          onTogglePlan={async (planId) => {
            await executeBillingAction(() => togglePlanActiveAction({ planId }));
          }}
          onDeletePlan={async (planId) => {
            await executeBillingAction(() => deletePlanAction({ planId }));
          }}
        />
      )}

      {activeSubTab === "rekening" && (
        <SubRekeningQris
          methods={methods}
          onSaveMethod={(payload) =>
            executeBillingAction(() => savePaymentMethodAction(payload))
          }
          onToggleMethod={async (methodId) => {
            await executeBillingAction(() =>
              togglePaymentMethodActiveAction({ methodId }),
            );
          }}
          onDeleteMethod={async (methodId) => {
            await executeBillingAction(() =>
              deletePaymentMethodAction({ methodId }),
            );
          }}
        />
      )}

      {activeSubTab === "beri-paket" && (
        <SubBeriPaket
          plans={plans}
          participants={participants}
          onSwitchToCreatePlan={() => router.push("/dashboard/billing/paket")}
          onGrantPlan={(payload) =>
            executeBillingAction(() => grantPlanDirectlyByAdminAction(payload))
          }
        />
      )}
    </div>
  );
}
