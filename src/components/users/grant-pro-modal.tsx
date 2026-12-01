"use client";

import { useState } from "react";
import Link from "next/link";
import {
  formatDateOnlyId,
  formatRupiah,
  type AdminManagedUserItem,
} from "@/components/users/user-admin-helpers";
import { createClientIdempotencyKey } from "@/components/billing/billing-types";

export type SelectableAdminPlan = {
  id: string;
  name: string;
  price: number;
  durationDays: number;
  isActive: boolean;
};

export function GrantProModal({
  targetUser,
  availablePlans,
  onClose,
  onConfirmPlan,
  onConfirmCustomDays,
}: {
  targetUser: AdminManagedUserItem;
  availablePlans: SelectableAdminPlan[];
  onClose: () => void;
  onConfirmPlan: (payload: {
    planId: string;
    generateInvoice: boolean;
    adminNote: string;
    idempotencyKey: string;
    confirmExtension: boolean;
  }) => void;
  onConfirmCustomDays: (payload: {
    days: number;
    idempotencyKey: string;
    confirmExtension: boolean;
  }) => void;
}) {
  const [selectedPlanId, setSelectedPlanId] = useState(
    availablePlans[0]?.id ?? "",
  );
  const [generateInvoice, setGenerateInvoice] = useState(false);
  const [adminNote, setAdminNote] = useState("");
  const [grantDays, setGrantDays] = useState<number>(30);
  const [confirmExtension, setConfirmExtension] = useState(false);
  const [idempotencyKey] = useState(() => createClientIdempotencyKey());

  const hasAdminPlans = availablePlans.length > 0;
  const waitingOrder = targetUser.ordersHistory.find(
    (o) => o.status === "WAITING_VERIFICATION",
  );
  const latestActiveSub = targetUser.subscriptionsHistory.find(
    (s) => s.status === "ACTIVE",
  );
  const needsExtensionCheck = Boolean(targetUser.isPremium && !waitingOrder);
  const isBlocked =
    Boolean(waitingOrder) || (needsExtensionCheck && !confirmExtension);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Beri Akses Pro ke Peserta"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <span className="inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-900 uppercase">
              Pemberian Paket oleh Admin
            </span>
            <h2 className="mt-1.5 text-lg font-extrabold text-slate-900">
              {targetUser.isPremium
                ? "Perpanjang Paket Pro"
                : "Berikan Paket Pro"}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {targetUser.name || "Peserta"} ({targetUser.email})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
          >
            ✕
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {waitingOrder && (
            <div className="rounded-2xl border border-red-300 bg-red-50 p-3.5 text-xs text-red-900">
              <p className="font-extrabold">
                Ada Bukti Bayar Mengantre (#{waitingOrder.invoiceNo})
              </p>
              <p className="mt-1 leading-relaxed">
                Peserta ini sudah mengunggah bukti bayar yang menunggu di-Accept.
                Silakan setujui melalui menu{" "}
                <Link
                  href="/dashboard/billing"
                  className="font-extrabold underline"
                >
                  Verifikasi &amp; Invoice
                </Link>{" "}
                agar tidak terjadi aktivasi ganda.
              </p>
            </div>
          )}

          {needsExtensionCheck && (
            <div className="space-y-2 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
              <p className="font-extrabold text-amber-900">
                Perhatian: Akun Ini Sudah PRO AKTIF
              </p>
              <p className="text-[11px] leading-relaxed text-amber-900/90">
                Aktif paket{" "}
                <strong>{targetUser.activePlanName || "Pro"}</strong> hingga{" "}
                <strong>
                  {formatDateOnlyId(targetUser.activeSubEndsAtIso)}
                </strong>
                {latestActiveSub?.grantedByName
                  ? ` (diaktifkan oleh ${latestActiveSub.grantedByName})`
                  : ""}
                .
              </p>
              <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-amber-300/80 bg-white p-2.5">
                <input
                  type="checkbox"
                  checked={confirmExtension}
                  onChange={(e) => setConfirmExtension(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#f04e18]"
                />
                <span className="text-[11px] leading-snug font-bold text-slate-800">
                  Ya, ini benar tambahan/perpanjangan paket resmi (bukan input ganda).
                </span>
              </label>
            </div>
          )}

          {hasAdminPlans ? (
            <>
              <div>
                <p className="text-xs font-bold text-slate-700">
                  Pilih Paket Langganan Buatan Admin
                </p>
                <div className="mt-2 space-y-2">
                  {availablePlans.map((plan) => {
                    const active = plan.id === selectedPlanId;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => setSelectedPlanId(plan.id)}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                          active
                            ? "border-[#072c4d] bg-sky-50/80 ring-2 ring-[#072c4d]/15"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <div>
                          <p className="font-extrabold text-slate-900">
                            {plan.name}
                          </p>
                          <p className="text-[11px] font-bold text-[#f04e18]">
                            {formatRupiah(plan.price)}
                          </p>
                        </div>
                        <span className="rounded-lg bg-[#072c4d] px-2.5 py-1 text-[10px] font-extrabold text-white">
                          {plan.durationDays} Hari
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-3.5 text-xs">
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={generateInvoice}
                    onChange={(e) => setGenerateInvoice(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#072c4d]"
                  />
                  <div>
                    <p className="font-extrabold text-[#072c4d]">
                      Terbitkan Invoice Resmi &amp; Kirim ke Chat
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                      Centang jika ingin menerbitkan Invoice PDF resmi ke riwayat order &amp; Chat peserta, atau biarkan kosong untuk langsung mengaktifkan paket saja.
                    </p>
                  </div>
                </label>

                {generateInvoice && (
                  <div className="mt-3 border-t border-sky-200/80 pt-2.5">
                    <label
                      htmlFor="grant-modal-note"
                      className="block text-[11px] font-bold text-slate-700"
                    >
                      Catatan pada Invoice (Opsional)
                    </label>
                    <input
                      id="grant-modal-note"
                      type="text"
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      placeholder="Contoh: Aktivasi Beasiswa / Konfirmasi Manual"
                      className="mt-1 h-9 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-medium text-slate-900 focus:border-[#072c4d] focus:outline-none"
                    />
                  </div>
                )}
              </div>
            </>
          ) : (
            <div>
              <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900">
                Belum ada paket resmi di menu{" "}
                <Link
                  href="/dashboard/billing/paket"
                  className="font-extrabold underline"
                >
                  Verifikasi Billing &gt; Paket Langganan
                </Link>
                . Anda tetap dapat mengaktifkan berdasarkan durasi hari di bawah:
              </div>
              <label
                htmlFor="grant-duration-days"
                className="block text-xs font-bold text-slate-700"
              >
                Pilih Durasi Masa Aktif Pro (Hari)
              </label>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {[7, 30, 90, 365].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setGrantDays(d)}
                    className={`h-9 cursor-pointer rounded-xl border text-xs font-extrabold transition ${
                      grantDays === d
                        ? "border-[#072c4d] bg-[#072c4d] text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {d} Hari
                  </button>
                ))}
              </div>
              <input
                id="grant-duration-days"
                type="number"
                min={1}
                max={3650}
                value={grantDays}
                onChange={(e) =>
                  setGrantDays(Math.max(1, Number(e.target.value) || 1))
                }
                className="mt-2.5 h-10 w-full rounded-xl border border-slate-300 px-3.5 text-xs font-bold text-slate-900 focus:border-[#072c4d] focus:outline-none"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 cursor-pointer rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={isBlocked}
              onClick={() => {
                if (hasAdminPlans && selectedPlanId) {
                  onConfirmPlan({
                    planId: selectedPlanId,
                    generateInvoice,
                    adminNote,
                    idempotencyKey,
                    confirmExtension,
                  });
                } else {
                  onConfirmCustomDays({
                    days: grantDays,
                    idempotencyKey,
                    confirmExtension,
                  });
                }
              }}
              className="h-10 cursor-pointer rounded-xl bg-[#f04e18] px-5 text-xs font-extrabold text-white shadow-sm hover:bg-[#d94110] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {hasAdminPlans
                ? generateInvoice
                  ? "Aktifkan & Cetak Invoice"
                  : "Aktifkan Paket"
                : `Aktifkan Pro (${grantDays} Hari)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
