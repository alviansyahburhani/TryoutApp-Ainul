"use client";

import { useState } from "react";
import Link from "next/link";
import {
  formatDateOnlyId,
  formatRupiah,
  type AdminManagedUserItem,
} from "@/components/users/user-admin-helpers";
import {
  createClientIdempotencyKey,
  formatPlanDurationLabel,
  isLifetimeDate,
} from "@/components/billing/billing-types";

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
}) {
  const [selectedPlanId, setSelectedPlanId] = useState(
    availablePlans[0]?.id ?? "",
  );
  const [generateInvoice, setGenerateInvoice] = useState(false);
  const [adminNote, setAdminNote] = useState("");
  const [confirmExtension, setConfirmExtension] = useState(false);
  const [idempotencyKey] = useState(() => createClientIdempotencyKey());

  const hasAdminPlans = availablePlans.length > 0;
  const waitingOrder = targetUser.ordersHistory.find(
    (o) => o.status === "WAITING_VERIFICATION",
  );
  const latestActiveSub = targetUser.subscriptionsHistory.find(
    (s) => s.status === "ACTIVE",
  );
  const alreadyLifetime = Boolean(
    targetUser.isPremium && isLifetimeDate(targetUser.activeSubEndsAtIso),
  );
  const needsExtensionCheck = Boolean(
    targetUser.isPremium && !waitingOrder && !alreadyLifetime,
  );
  const isBlocked =
    !hasAdminPlans ||
    !selectedPlanId ||
    Boolean(waitingOrder) ||
    alreadyLifetime ||
    (needsExtensionCheck && !confirmExtension);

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

          {alreadyLifetime && (
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-950">
              <p className="font-extrabold text-emerald-900">
                Akun Ini Sudah Berstatus Lifetime Access
              </p>
              <p className="mt-1 leading-relaxed text-emerald-900/90">
                Peserta ini sudah aktif paket{" "}
                <strong>{targetUser.activePlanName || "Lifetime Access"}</strong>{" "}
                (Lifetime Access), sehingga pemberian paket tambahan dikunci otomatis.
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
                  className="mt-0.5 h-4 w-4 accent-[#B88928]"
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
                          <p className="text-[11px] font-bold text-[#9A701C]">
                            {formatRupiah(plan.price)}
                          </p>
                        </div>
                        <span className="rounded-lg bg-[#072c4d] px-2.5 py-1 text-[10px] font-extrabold text-white">
                          {formatPlanDurationLabel(plan.durationDays)}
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
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-xs text-slate-700">
              <p className="font-extrabold text-slate-900">
                Belum Ada Paket Langganan Resmi
              </p>
              <p className="mt-1 leading-relaxed text-slate-600">
                Buat minimal 1 Paket Langganan terlebih dahulu di menu Verifikasi Billing agar paket yang diberikan seragam.
              </p>
              <Link
                href="/dashboard/billing/paket"
                className="mt-3 inline-flex h-9 items-center rounded-xl bg-[#072c4d] px-4 text-xs font-extrabold text-white hover:bg-[#04182b]"
              >
                Buat Paket Sekarang
              </Link>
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
            {hasAdminPlans && (
              <button
                type="button"
                disabled={isBlocked}
                onClick={() =>
                  onConfirmPlan({
                    planId: selectedPlanId,
                    generateInvoice,
                    adminNote,
                    idempotencyKey,
                    confirmExtension,
                  })
                }
                className="h-10 cursor-pointer rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-5 text-xs font-extrabold text-[#04182b] shadow-sm transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {generateInvoice
                  ? "Aktifkan & Cetak Invoice"
                  : "Aktifkan Paket"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
