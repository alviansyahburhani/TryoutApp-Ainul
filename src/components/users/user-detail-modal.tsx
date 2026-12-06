"use client";

import { useState } from "react";
import {
  formatDateOnlyId,
  formatDateTimeId,
  formatRupiah,
  getInitials,
  type AdminManagedUserItem,
  type UserOrderRecord,
} from "@/components/users/user-admin-helpers";
import { InvoicePreviewModal } from "@/components/billing/invoice-preview-modal";
import {
  formatPlanDurationLabel,
  isLifetimeDate,
  isLifetimeDuration,
  type AdminOrderItem,
} from "@/components/billing/billing-types";

export function UserDetailModal({
  selectedUser,
  currentAdminId,
  onClose,
  onOpenGrantPro,
  onRevokePro,
  onUnlockLogin,
  onForceLogoutDevices,
  onChangeRole,
  onToggleBan,
}: {
  selectedUser: AdminManagedUserItem;
  currentAdminId: string;
  onClose: () => void;
  onOpenGrantPro: (user: AdminManagedUserItem) => void;
  onRevokePro: (userId: string) => void;
  onUnlockLogin: (userId: string) => void;
  onForceLogoutDevices: (userId: string) => void;
  onChangeRole: (userId: string, newRole: "ADMIN" | "PARTICIPANT") => void;
  onToggleBan: (userId: string) => void;
}) {
  const [detailTab, setDetailTab] = useState<
    "BIODATA" | "TRYOUT" | "SUBSCRIPTION"
  >("BIODATA");
  const [previewOrder, setPreviewOrder] = useState<AdminOrderItem | null>(null);

  function openInvoiceForOrder(o: UserOrderRecord) {
    setPreviewOrder({
      id: o.id,
      invoiceNo: o.invoiceNo,
      status: o.status,
      baseAmount: o.baseAmount,
      totalAmount: o.totalAmount,
      proofUrl: o.proofUrl,
      proofUploadedAtIso: o.proofUploadedAtIso,
      userNote: o.userNote,
      rejectReason: o.rejectReason,
      createdAtIso: o.createdAtIso,
      verifiedAtIso: o.verifiedAtIso,
      expiresAtIso: o.expiresAtIso,
      userId: selectedUser.id,
      userName: selectedUser.name || "Peserta",
      userEmail: selectedUser.email,
      userWhatsapp: selectedUser.whatsapp,
      userInstitution: selectedUser.institution,
      planId: o.planId,
      planName: o.planName,
      planDurationDays: o.planDurationDays,
      paymentMethodName: o.paymentMethodName,
      verifiedByName: o.verifiedByName,
      subscriptionStartsAtIso: o.subscriptionStartsAtIso,
      subscriptionEndsAtIso: o.subscriptionEndsAtIso,
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Detail lengkap pengguna ${selectedUser.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white p-6 text-slate-900 shadow-2xl sm:p-7">
        {/* Header Profil Detail */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="flex items-center gap-3.5">
            {selectedUser.image ? (
              <img
                src={selectedUser.image}
                alt=""
                className="h-14 w-14 rounded-2xl border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#072c4d] text-base font-extrabold text-white">
                {getInitials(selectedUser.name, selectedUser.email)}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
                  {selectedUser.name || "Belum Mengisi Nama"}
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                    selectedUser.role === "ADMIN"
                      ? "bg-[#072c4d] text-white"
                      : selectedUser.isPremium
                        ? "bg-amber-100 text-amber-900"
                        : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {selectedUser.role === "ADMIN"
                    ? "Administrator"
                    : selectedUser.isPremium
                      ? "Peserta Pro"
                      : "Peserta Gratis"}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-600">
                {selectedUser.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
          >
            ✕
          </button>
        </div>

        {/* Sub-Tab di dalam Modal Detail */}
        <div className="mt-4 flex flex-wrap gap-2 border-b border-slate-100 pb-3">
          <button
            type="button"
            onClick={() => setDetailTab("BIODATA")}
            className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
              detailTab === "BIODATA"
                ? "bg-[#072c4d] text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            Biodata &amp; Keamanan Akun
          </button>
          <button
            type="button"
            onClick={() => setDetailTab("TRYOUT")}
            className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
              detailTab === "TRYOUT"
                ? "bg-[#072c4d] text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            Riwayat Skor Tryout ({selectedUser.attemptsHistory.length})
          </button>
          <button
            type="button"
            onClick={() => setDetailTab("SUBSCRIPTION")}
            className={`cursor-pointer rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
              detailTab === "SUBSCRIPTION"
                ? "bg-[#072c4d] text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            Riwayat Langganan &amp; Order (
            {selectedUser.subscriptionsHistory.length})
          </button>
        </div>

        {/* ISI TAB 1: BIODATA & KEAMANAN + TOMBOL AKSI ADMIN */}
        {detailTab === "BIODATA" && (
          <div className="mt-5 space-y-5">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                <p className="text-[11px] font-bold text-slate-500 uppercase">
                  Nomor WhatsApp
                </p>
                <p className="mt-1 text-sm font-extrabold text-slate-900">
                  {selectedUser.whatsapp ? (
                    <a
                      href={`https://wa.me/${selectedUser.whatsapp}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-700 underline"
                    >
                      +{selectedUser.whatsapp} (Chat WhatsApp)
                    </a>
                  ) : (
                    "Belum diisi"
                  )}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                <p className="text-[11px] font-bold text-slate-500 uppercase">
                  Jenis Kelamin &amp; Instansi
                </p>
                <p className="mt-1 text-sm font-extrabold text-slate-900">
                  {selectedUser.gender === "MALE"
                    ? "Laki-Laki"
                    : selectedUser.gender === "FEMALE"
                      ? "Perempuan"
                      : "Belum diisi"}{" "}
                  • {selectedUser.institution || "Instansi belum diisi"}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:col-span-2">
                <p className="text-[11px] font-bold text-slate-500 uppercase">
                  Alamat Domisili Lengkap
                </p>
                <p className="mt-1 text-xs leading-relaxed font-semibold text-slate-800">
                  {selectedUser.domicile || "Belum mengisi alamat domisili."}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                <p className="text-[11px] font-bold text-slate-500 uppercase">
                  Jejak Waktu Akun
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
                  <li>
                    <strong>Tanggal Daftar:</strong>{" "}
                    {formatDateTimeId(selectedUser.createdAtIso)}
                  </li>
                  <li>
                    <strong>Login Terakhir:</strong>{" "}
                    {formatDateTimeId(selectedUser.lastLoginAtIso)}
                  </li>
                  <li>
                    <strong>Update Data Terakhir:</strong>{" "}
                    {formatDateTimeId(selectedUser.updatedAtIso)}
                  </li>
                  <li>
                    <strong>Selesai Onboarding:</strong>{" "}
                    {formatDateTimeId(selectedUser.profileCompletedAtIso)}
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                <p className="text-[11px] font-bold text-slate-500 uppercase">
                  Metode Login &amp; Keamanan
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
                  <li>
                    <strong>Provider OAuth:</strong>{" "}
                    {selectedUser.oauthProviders.length > 0
                      ? selectedUser.oauthProviders.join(", ").toUpperCase()
                      : "Tidak terhubung Google"}
                  </li>
                  <li>
                    <strong>Password Email:</strong>{" "}
                    {selectedUser.hasPassword
                      ? "Sudah diatur"
                      : "Belum diatur (Login via Google)"}
                  </li>
                  <li>
                    <strong>Percobaan Login Gagal:</strong>{" "}
                    {selectedUser.failedLoginAttempts}x
                  </li>
                  <li>
                    <strong>Status Akun:</strong>{" "}
                    {selectedUser.isBanned
                      ? "Dibekukan (Banned)"
                      : selectedUser.isCurrentlyLocked
                        ? `Terkunci s/d ${formatDateTimeId(selectedUser.lockedUntilIso)}`
                        : "Aktif Normal"}
                  </li>
                </ul>
              </div>
            </div>

            {/* Panel Kontrol Aksi Admin */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-extrabold text-slate-900">
                Tindakan Administrasi pada Akun Ini
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                {selectedUser.role === "PARTICIPANT" && (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenGrantPro(selectedUser)}
                      className="h-9 cursor-pointer rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-4 text-xs font-extrabold text-[#04182b] transition hover:brightness-105"
                    >
                      {selectedUser.isPremium
                        ? "+ Perpanjang Masa Aktif Pro"
                        : "Beri Akses Pro Manual"}
                    </button>

                    {selectedUser.isPremium && (
                      <button
                        type="button"
                        onClick={() => onRevokePro(selectedUser.id)}
                        className="h-9 cursor-pointer rounded-xl border border-amber-400 bg-amber-50 px-3.5 text-xs font-extrabold text-amber-900 hover:bg-amber-100"
                      >
                        Cabut Status Pro
                      </button>
                    )}
                  </>
                )}

                {selectedUser.isCurrentlyLocked && (
                  <button
                    type="button"
                    onClick={() => onUnlockLogin(selectedUser.id)}
                    className="h-9 cursor-pointer rounded-xl bg-amber-500 px-3.5 text-xs font-extrabold text-white hover:bg-amber-600"
                  >
                    Buka Kunci Login Sementara
                  </button>
                )}

                {selectedUser.id !== currentAdminId && (
                  <>
                    <button
                      type="button"
                      onClick={() => onForceLogoutDevices(selectedUser.id)}
                      className="h-9 cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      Paksa Logout Semua Perangkat
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onChangeRole(
                          selectedUser.id,
                          selectedUser.role === "ADMIN"
                            ? "PARTICIPANT"
                            : "ADMIN",
                        )
                      }
                      className="h-9 cursor-pointer rounded-xl border border-[#072c4d] bg-white px-3.5 text-xs font-bold text-[#072c4d] hover:bg-sky-50"
                    >
                      {selectedUser.role === "ADMIN"
                        ? "Ubah Jadi Peserta"
                        : "Jadikan Admin"}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleBan(selectedUser.id)}
                      className={`h-9 cursor-pointer rounded-xl px-4 text-xs font-extrabold text-white ${
                        selectedUser.isBanned
                          ? "bg-emerald-600 hover:bg-emerald-700"
                          : "bg-red-600 hover:bg-red-700"
                      }`}
                    >
                      {selectedUser.isBanned
                        ? "Aktifkan Kembali Akun (Unban)"
                        : "Bekukan Akun (Ban)"}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ISI TAB 2: RIWAYAT PENGERJAAN TRYOUT */}
        {detailTab === "TRYOUT" && (
          <div className="mt-5">
            {selectedUser.attemptsHistory.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 py-10 text-center text-xs text-slate-500">
                Pengguna ini belum memiliki riwayat pengerjaan simulasi tryout
                yang diselesaikan.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] font-extrabold text-slate-600 uppercase">
                    <tr>
                      <th className="px-4 py-3">Paket Simulasi Tryout</th>
                      <th className="px-4 py-3">Waktu Selesai</th>
                      <th className="px-4 py-3">Skor Total</th>
                      <th className="px-4 py-3">Rincian Jawaban</th>
                      <th className="px-4 py-3">Status PG</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedUser.attemptsHistory.map((a) => {
                      const passed =
                        a.passingScore !== null
                          ? a.score >= a.passingScore
                          : true;
                      return (
                        <tr key={a.id}>
                          <td className="px-4 py-3 font-bold text-slate-900">
                            <span className="mr-1.5 rounded bg-[#F3D77D]/30 px-1.5 py-0.5 text-[10px] font-extrabold text-[#8A6418]">
                              {a.tryoutCategory}
                            </span>
                            {a.tryoutTitle}
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {formatDateTimeId(a.finishedAtIso || a.startedAtIso)}
                          </td>
                          <td className="px-4 py-3 font-extrabold text-[#072c4d]">
                            {a.score}
                            {a.passingScore !== null && (
                              <span className="ml-1 font-normal text-slate-400">
                                (PG: {a.passingScore})
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            Benar: <strong>{a.correctCount}</strong> • Salah:{" "}
                            <strong>{a.wrongCount}</strong> • Kosong:{" "}
                            <strong>{a.emptyCount}</strong>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                passed
                                  ? "bg-emerald-100 text-emerald-900"
                                  : "bg-amber-100 text-amber-900"
                              }`}
                            >
                              {passed ? "Lulus PG" : "Belum Lulus"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ISI TAB 3: RIWAYAT LANGGANAN & ORDER */}
        {detailTab === "SUBSCRIPTION" && (
          <div className="mt-5 space-y-5">
            <div>
              <h3 className="text-xs font-extrabold tracking-wide text-slate-700 uppercase">
                Riwayat Langganan Paket Pro (
                {selectedUser.subscriptionsHistory.length})
              </h3>
              {selectedUser.subscriptionsHistory.length === 0 ? (
                <div className="mt-2 rounded-2xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
                  Belum ada riwayat langganan Pro pada akun ini.
                </div>
              ) : (
                <div className="mt-2 overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] font-extrabold text-slate-600 uppercase">
                      <tr>
                        <th className="px-4 py-3">Nama Paket</th>
                        <th className="px-4 py-3">Mulai — Berakhir</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Sumber / Verifikator</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedUser.subscriptionsHistory.map((s) => {
                        const matchedOrder = s.invoiceNo
                          ? selectedUser.ordersHistory.find(
                              (ord) => ord.invoiceNo === s.invoiceNo,
                            ) ?? null
                          : null;
                        const planTitleHasDays = /hari/i.test(s.planName);

                        return (
                          <tr key={s.id}>
                            <td className="px-4 py-3 font-bold text-slate-900">
                              <p>
                                {isLifetimeDuration(s.durationDays) ||
                                isLifetimeDate(s.endsAtIso)
                                  ? `${s.planName} (Lifetime Access)`
                                  : planTitleHasDays
                                    ? s.planName
                                    : `${s.planName} (${formatPlanDurationLabel(s.durationDays)})`}
                              </p>
                              {s.orderNote && (
                                <p className="mt-0.5 text-[11px] font-normal text-slate-500">
                                  Catatan: {s.orderNote}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                              {formatDateOnlyId(s.startsAtIso)} s/d{" "}
                              <strong>{formatDateOnlyId(s.endsAtIso)}</strong>
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                  s.status === "ACTIVE"
                                    ? "bg-emerald-100 text-emerald-900"
                                    : s.status === "REVOKED"
                                      ? "bg-red-100 text-red-900"
                                      : "bg-slate-100 text-slate-700"
                                }`}
                              >
                                {s.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span>
                                  {s.invoiceNo
                                    ? `Invoice #${s.invoiceNo}`
                                    : "Aktivasi Manual"}{" "}
                                  {s.grantedByName
                                    ? `(oleh ${s.grantedByName})`
                                    : ""}
                                </span>
                                {matchedOrder && matchedOrder.status === "PAID" && (
                                  <button
                                    type="button"
                                    onClick={() => openInvoiceForOrder(matchedOrder)}
                                    className="cursor-pointer rounded-lg bg-[#072c4d] px-2.5 py-1 text-[10px] font-extrabold text-white hover:bg-[#04182b]"
                                  >
                                    Invoice (PDF)
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div>
              <h3 className="text-xs font-extrabold tracking-wide text-slate-700 uppercase">
                Riwayat Order &amp; Invoice Resmi (
                {selectedUser.ordersHistory.length})
              </h3>
              {selectedUser.ordersHistory.length === 0 ? (
                <div className="mt-2 rounded-2xl border border-dashed border-slate-200 py-7 text-center text-xs text-slate-500">
                  Belum ada riwayat invoice pada akun ini (aktivasi sebelumnya dilakukan tanpa cetak invoice).
                </div>
              ) : (
                <div className="mt-2 overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] font-extrabold text-slate-600 uppercase">
                      <tr>
                        <th className="px-4 py-3">No. Invoice</th>
                        <th className="px-4 py-3">Paket &amp; Catatan</th>
                        <th className="px-4 py-3">Nominal</th>
                        <th className="px-4 py-3">Status &amp; Verifikator</th>
                        <th className="px-4 py-3 text-right">Dokumen</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedUser.ordersHistory.map((o) => (
                        <tr key={o.id}>
                          <td className="px-4 py-3">
                            <p className="font-mono font-bold text-[#072c4d]">
                              #{o.invoiceNo}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {formatDateTimeId(o.createdAtIso)}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            <p className="font-bold text-slate-900">
                              {o.planName}
                            </p>
                            {o.userNote && (
                              <p className="mt-0.5 text-[11px] text-slate-500">
                                Catatan: {o.userNote}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 font-extrabold text-[#072c4d]">
                            {formatRupiah(o.totalAmount)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                o.status === "PAID"
                                  ? "bg-emerald-100 text-emerald-900"
                                  : o.status === "REJECTED"
                                    ? "bg-red-100 text-red-900"
                                    : "bg-amber-100 text-amber-900"
                              }`}
                            >
                              {o.status === "PAID" ? "LUNAS" : o.status}
                            </span>
                            {o.verifiedByName && (
                              <p className="mt-0.5 text-[11px] text-slate-500">
                                oleh {o.verifiedByName}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {o.status === "PAID" && (
                              <button
                                type="button"
                                onClick={() => openInvoiceForOrder(o)}
                                className="h-8 cursor-pointer rounded-lg bg-[#072c4d] px-3 text-[11px] font-extrabold text-white hover:bg-[#04182b]"
                              >
                                Invoice (PDF)
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {previewOrder && (
        <InvoicePreviewModal
          order={previewOrder}
          onClose={() => setPreviewOrder(null)}
        />
      )}
    </div>
  );
}
