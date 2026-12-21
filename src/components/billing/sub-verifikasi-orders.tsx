"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  formatBillingDateTime,
  formatPlanDurationLabel,
  formatRupiah,
  getOrderStatusBadge,
  preventEnterSubmitOnInputs,
  type AdminOrderItem,
} from "@/components/billing/billing-types";
import { InvoicePreviewModal } from "@/components/billing/invoice-preview-modal";

const ITEMS_PER_PAGE = 5;

export function SubVerifikasiOrders({
  orders,
  onApproveOrder,
  onRejectOrder,
  onSwitchToGrantTab,
}: {
  orders: AdminOrderItem[];
  onApproveOrder: (orderId: string) => Promise<void>;
  onRejectOrder: (orderId: string, reason: string) => Promise<void>;
  onSwitchToGrantTab: () => void;
}) {
  const [statusFilter, setStatusFilter] = useState<
    | "ALL"
    | "WAITING_VERIFICATION"
    | "PENDING"
    | "PAID"
    | "DIBATALKAN_ATAU_DITOLAK"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  // Modal Lihat Bukti Transfer
  const [proofOrder, setProofOrder] = useState<AdminOrderItem | null>(null);
  // Modal Tolak Pembayaran
  const [rejectTarget, setRejectTarget] = useState<AdminOrderItem | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState("");
  // Modal Preview & Download Invoice PDF
  const [invoiceOrder, setInvoiceOrder] = useState<AdminOrderItem | null>(null);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter === "DIBATALKAN_ATAU_DITOLAK") {
        if (
          o.status !== "CANCELLED" &&
          o.status !== "EXPIRED" &&
          o.status !== "REJECTED"
        ) {
          return false;
        }
      } else if (statusFilter !== "ALL" && o.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        o.invoiceNo.toLowerCase().includes(q) ||
        o.userName.toLowerCase().includes(q) ||
        o.userEmail.toLowerCase().includes(q) ||
        (o.userWhatsapp ?? "").toLowerCase().includes(q) ||
        o.planName.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, searchQuery]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredOrders.length / ITEMS_PER_PAGE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * ITEMS_PER_PAGE;
  const paginatedOrders = useMemo(
    () => filteredOrders.slice(startIdx, startIdx + ITEMS_PER_PAGE),
    [filteredOrders, startIdx],
  );

  async function handleConfirmReject() {
    if (!rejectTarget) return;
    if (rejectReason.trim().length < 4) {
      setRejectError(
        "Mohon isi alasan penolakan minimal 4 karakter agar peserta memahami kekurangannya.",
      );
      return;
    }
    const targetId = rejectTarget.id;
    const reasonText = rejectReason.trim();
    setRejectTarget(null);
    setRejectReason("");
    setRejectError("");
    await onRejectOrder(targetId, reasonText);
  }

  return (
    <div className="min-w-0 space-y-5">
      <div className="min-w-0 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-6">
        {/* Header Sub-Bab 1 + Filter & Search */}
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
              Verifikasi Pembayaran &amp; Riwayat Invoice
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Periksa bukti bayar dari peserta/chat. Saat di-Accept, paket Pro langsung aktif &amp; Invoice PDF otomatis dikirim ke Chat peserta.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onSwitchToGrantTab}
              className="h-10 cursor-pointer rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-4 text-xs font-extrabold whitespace-nowrap text-[#04182b] shadow-2xs transition hover:brightness-105"
            >
              + Berikan Paket Langsung
            </button>
          </div>
        </div>

        {/* Baris Filter Status & Pencarian */}
        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: "ALL", label: "Semua Transaksi" },
                { key: "WAITING_VERIFICATION", label: "Menunggu Accept" },
                { key: "PENDING", label: "Proses Pembayaran" },
                { key: "PAID", label: "Pesanan Selesai (Invoice)" },
                {
                  key: "DIBATALKAN_ATAU_DITOLAK",
                  label: "Dibatalkan / Ditolak",
                },
              ] as const
            ).map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => {
                  setStatusFilter(pill.key);
                  setCurrentPage(1);
                }}
                className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-extrabold transition ${statusFilter === pill.key
                  ? "bg-[#072c4d] text-white shadow-2xs"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-68 lg:shrink-0">
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari invoice, nama, email, paket..."
              aria-label="Cari invoice atau peserta"
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pr-3.5 pl-9 text-xs font-medium text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Daftar Order & Invoice (Responsif Penuh di Segala Ukuran Layar) */}
        {filteredOrders.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-200 px-4 py-14 text-center">
            <p className="text-sm font-bold text-slate-700">
              Belum ada data transaksi atau invoice pada kategori ini.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Transaksi baru dari peserta maupun pemberian paket ber-invoice akan muncul otomatis di urutan teratas.
            </p>
          </div>
        ) : (
          <>
            {/* 1. TAMPILAN KARTU RESPONSIF (Mobile, Tablet, & Layar Menengah < 1280px) */}
            <div className="mt-5 space-y-3.5 xl:hidden">
              {paginatedOrders.map((o) => {
                const statusMeta = getOrderStatusBadge(o.status);
                const isFreeClaim = o.totalAmount === 0;

                return (
                  <article
                    key={o.id}
                    className={`rounded-2xl border p-4 transition ${o.status === "WAITING_VERIFICATION"
                      ? isFreeClaim
                        ? "border-slate-300 bg-slate-100/70"
                        : "border-amber-200 bg-amber-50/35"
                      : "border-slate-200/90 bg-slate-50/40"
                      }`}
                  >
                    {/* Baris Atas: No Invoice + Badge Status */}
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200/80 pb-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-mono text-xs font-extrabold text-[#072c4d] sm:text-sm">
                            #{o.invoiceNo}
                          </p>
                          <span
                            className={`inline-block rounded-md px-2 py-0.5 text-[9px] font-black tracking-wider uppercase ${isFreeClaim
                              ? "border border-slate-300 bg-slate-200 text-slate-800"
                              : "border border-amber-200 bg-amber-100/80 text-[#7A5410]"
                              }`}
                          >
                            {isFreeClaim ? "Klaim Gratis (Syarat)" : "Pembayaran Pro"}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Dibuat: {formatBillingDateTime(o.createdAtIso)}
                        </p>
                        {o.verifiedAtIso && (
                          <p className="text-[11px] text-emerald-700">
                            Verifikasi: {formatBillingDateTime(o.verifiedAtIso)}
                            {o.verifiedByName ? ` (oleh ${o.verifiedByName})` : ""}
                          </p>
                        )}
                      </div>

                      <span
                        className={`inline-block shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold whitespace-nowrap ${statusMeta.className}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>

                    {/* Grid Informasi Peserta, Paket, & Metode Pembayaran */}
                    <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                      {/* Data Peserta */}
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                          Data Peserta
                        </p>
                        <p className="mt-0.5 truncate font-extrabold text-slate-900">
                          {o.userName}
                        </p>
                        <p className="truncate text-slate-500">{o.userEmail}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          {o.userWhatsapp && (
                            <a
                              href={`https://wa.me/${o.userWhatsapp}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-bold text-emerald-700 underline"
                            >
                              +{o.userWhatsapp}
                            </a>
                          )}
                          <Link
                            href={`/dashboard/chat?userId=${encodeURIComponent(o.userId)}`}
                            className="font-bold text-[#0c4f82] underline"
                          >
                            Buka Chat
                          </Link>
                        </div>
                      </div>

                      {/* Paket & Nominal */}
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                          Paket &amp; Nominal
                        </p>
                        <p className="mt-0.5 font-extrabold text-slate-900">
                          {o.planName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Durasi: {formatPlanDurationLabel(o.planDurationDays)}
                        </p>
                        {isFreeClaim ? (
                          <p className="mt-0.5 text-sm font-black text-slate-700">
                            Rp 0 (Gratis)
                          </p>
                        ) : (
                          <p className="mt-0.5 text-sm font-black text-[#9A701C]">
                            {formatRupiah(o.totalAmount)}
                          </p>
                        )}
                      </div>

                      {/* Metode & Bukti Bayar */}
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                          {isFreeClaim ? "Metode & Bukti Syarat" : "Metode & Bukti Bayar"}
                        </p>
                        <p className="mt-0.5 font-bold text-slate-800">
                          {o.paymentMethodName ||
                            (isFreeClaim
                              ? "Verifikasi Syarat Gratis"
                              : "Aktivasi Langsung Admin")}
                        </p>
                        {o.userNote && (
                          <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">
                            Catatan: {o.userNote}
                          </p>
                        )}
                        {o.proofUrl ? (
                          <button
                            type="button"
                            onClick={() => setProofOrder(o)}
                            className={`mt-1.5 inline-flex cursor-pointer items-center gap-1 rounded-lg border bg-white px-2.5 py-1 text-[11px] font-extrabold ${isFreeClaim
                              ? "border-slate-600 text-slate-800 hover:bg-slate-100"
                              : "border-[#072c4d] text-[#072c4d] hover:bg-sky-50"
                              }`}
                          >
                            {isFreeClaim ? "Lihat Bukti Syarat" : "Lihat Bukti Bayar"}
                          </button>
                        ) : (
                          <span className="mt-1 inline-block text-[11px] text-slate-400">
                            {o.status === "PAID"
                              ? "Tanpa lampiran bukti"
                              : "Belum ada foto bukti"}
                          </span>
                        )}
                      </div>
                    </div>

                    {o.status === "REJECTED" && o.rejectReason && (
                      <div className="mt-3 rounded-xl border border-red-200 bg-red-50/70 px-3 py-2 text-[11px] font-semibold text-red-800">
                        Alasan Penolakan: {o.rejectReason}
                      </div>
                    )}

                    {/* Baris Tombol Tindakan Admin */}
                    {(o.status === "WAITING_VERIFICATION" ||
                      o.status === "PENDING" ||
                      o.status === "PAID") && (
                        <div className="mt-3.5 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200/80 pt-3">
                          {(o.status === "WAITING_VERIFICATION" ||
                            o.status === "PENDING") && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRejectTarget(o);
                                    setRejectReason("");
                                    setRejectError("");
                                  }}
                                  className="h-9 cursor-pointer rounded-xl border border-red-300 bg-red-50 px-3.5 text-xs font-extrabold text-red-800 transition hover:bg-red-100"
                                >
                                  Tolak
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onApproveOrder(o.id)}
                                  className="h-9 cursor-pointer rounded-xl bg-emerald-600 px-4 text-xs font-extrabold text-white shadow-2xs transition hover:bg-emerald-700"
                                >
                                  Accept (Setujui)
                                </button>
                              </>
                            )}

                          {o.status === "PAID" &&
                            (isFreeClaim ? (
                              <span className="inline-flex h-8 items-center rounded-xl border border-slate-300 bg-slate-100 px-3 text-xs font-extrabold text-slate-800">
                                Akses Tryout Aktif
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setInvoiceOrder(o)}
                                className="h-9 cursor-pointer rounded-xl bg-[#072c4d] px-4 text-xs font-extrabold text-white shadow-2xs transition hover:bg-[#04182b]"
                              >
                                Invoice (PDF)
                              </button>
                            ))}
                        </div>
                      )}
                  </article>
                );
              })}
            </div>

            {/* 2. TAMPILAN TABEL DESKTOP FLUID (>= 1280px, Tanpa Overflow paksa) */}
            <div className="mt-5 hidden min-w-0 overflow-x-auto xl:block">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-extrabold tracking-wider text-slate-600 uppercase">
                    <th className="rounded-tl-xl px-3.5 py-3.5">
                      No. Invoice &amp; Waktu
                    </th>
                    <th className="px-3.5 py-3.5">Data Peserta</th>
                    <th className="px-3.5 py-3.5">Paket &amp; Nominal</th>
                    <th className="px-3.5 py-3.5">Metode &amp; Bukti Bayar</th>
                    <th className="px-3.5 py-3.5">Status</th>
                    <th className="rounded-tr-xl px-3.5 py-3.5 text-right">
                      Tindakan Admin
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedOrders.map((o) => {
                    const statusMeta = getOrderStatusBadge(o.status);
                    const isFreeClaim = o.totalAmount === 0;

                    return (
                      <tr
                        key={o.id}
                        className={`transition hover:bg-sky-50/40 ${o.status === "WAITING_VERIFICATION"
                          ? isFreeClaim
                            ? "bg-slate-100/65"
                            : "bg-amber-50/30"
                          : "bg-white"
                          }`}
                      >
                        <td className="px-3.5 py-4 align-top">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="font-mono font-extrabold whitespace-nowrap text-[#072c4d]">
                              #{o.invoiceNo}
                            </p>
                            <span
                              className={`inline-block rounded-md px-1.5 py-0.5 text-[9px] font-black tracking-wider whitespace-nowrap uppercase ${isFreeClaim
                                ? "border border-slate-300 bg-slate-200 text-slate-800"
                                : "border border-amber-200 bg-amber-100/80 text-[#7A5410]"
                                }`}
                            >
                              {isFreeClaim ? "Klaim Gratis (Syarat)" : "Pembayaran Pro"}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            Dibuat: {formatBillingDateTime(o.createdAtIso)}
                          </p>
                          {o.verifiedAtIso && (
                            <p className="text-[11px] text-emerald-700">
                              Verifikasi: {formatBillingDateTime(o.verifiedAtIso)}
                              {o.verifiedByName ? ` (oleh ${o.verifiedByName})` : ""}
                            </p>
                          )}
                        </td>

                        <td className="px-3.5 py-4 align-top">
                          <p className="font-extrabold text-slate-900">
                            {o.userName}
                          </p>
                          <p className="max-w-[200px] truncate text-slate-500">
                            {o.userEmail}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            {o.userWhatsapp && (
                              <a
                                href={`https://wa.me/${o.userWhatsapp}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-bold whitespace-nowrap text-emerald-700 underline"
                              >
                                +{o.userWhatsapp}
                              </a>
                            )}
                            <Link
                              href={`/dashboard/chat?userId=${encodeURIComponent(o.userId)}`}
                              className="font-bold whitespace-nowrap text-[#0c4f82] underline"
                            >
                              Buka Chat
                            </Link>
                          </div>
                        </td>

                        <td className="px-3.5 py-4 align-top">
                          <p className="font-extrabold text-slate-900">
                            {o.planName}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Durasi: {formatPlanDurationLabel(o.planDurationDays)}
                          </p>
                          {isFreeClaim ? (
                            <p className="mt-1 text-xs font-black whitespace-nowrap text-slate-700">
                              Rp 0 (Gratis)
                            </p>
                          ) : (
                            <p className="mt-1 text-sm font-black whitespace-nowrap text-[#9A701C]">
                              {formatRupiah(o.totalAmount)}
                            </p>
                          )}
                        </td>

                        <td className="px-3.5 py-4 align-top">
                          <p className="font-bold text-slate-800">
                            {o.paymentMethodName ||
                              (isFreeClaim
                                ? "Verifikasi Syarat Gratis"
                                : "Aktivasi Langsung Admin")}
                          </p>
                          {o.userNote && (
                            <p className="mt-0.5 max-w-[180px] truncate text-[11px] text-slate-500">
                              Catatan: {o.userNote}
                            </p>
                          )}
                          {o.proofUrl ? (
                            <button
                              type="button"
                              onClick={() => setProofOrder(o)}
                              className={`mt-1.5 inline-flex cursor-pointer items-center gap-1 rounded-lg border bg-white px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap ${isFreeClaim
                                ? "border-slate-600 text-slate-800 hover:bg-slate-100"
                                : "border-[#072c4d] text-[#072c4d] hover:bg-sky-50"
                                }`}
                            >
                              {isFreeClaim ? "Lihat Bukti Syarat" : "Lihat Bukti Bayar"}
                            </button>
                          ) : (
                            <span className="mt-1 inline-block text-[11px] text-slate-400">
                              {o.status === "PAID"
                                ? "Tanpa lampiran bukti"
                                : "Belum ada foto bukti"}
                            </span>
                          )}
                        </td>

                        <td className="px-3.5 py-4 align-top">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold whitespace-nowrap ${statusMeta.className}`}
                          >
                            {statusMeta.label}
                          </span>
                          {o.status === "REJECTED" && o.rejectReason && (
                            <p className="mt-1 max-w-[160px] text-[11px] font-medium text-red-700">
                              Alasan: {o.rejectReason}
                            </p>
                          )}
                        </td>

                        <td className="px-3.5 py-4 text-right align-top">
                          <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                            {(o.status === "WAITING_VERIFICATION" ||
                              o.status === "PENDING") && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => onApproveOrder(o.id)}
                                    className="h-8 cursor-pointer rounded-lg bg-emerald-600 px-3 text-[11px] font-extrabold text-white shadow-2xs transition hover:bg-emerald-700"
                                  >
                                    Accept (Setujui)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRejectTarget(o);
                                      setRejectReason("");
                                      setRejectError("");
                                    }}
                                    className="h-8 cursor-pointer rounded-lg border border-red-300 bg-red-50 px-2.5 text-[11px] font-extrabold text-red-800 transition hover:bg-red-100"
                                  >
                                    Tolak
                                  </button>
                                </>
                              )}

                            {o.status === "PAID" &&
                              (isFreeClaim ? (
                                <span className="inline-flex h-8 items-center rounded-lg border border-slate-300 bg-slate-100 px-2.5 text-[11px] font-extrabold text-slate-800">
                                  Akses Aktif
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setInvoiceOrder(o)}
                                  className="h-8 cursor-pointer rounded-lg bg-[#072c4d] px-3 text-[11px] font-extrabold text-white shadow-2xs transition hover:bg-[#04182b]"
                                >
                                  Invoice (PDF)
                                </button>
                              ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Paginasi 5 Baris per Halaman */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold text-slate-500">
                Menampilkan{" "}
                <strong className="text-slate-900">{startIdx + 1}</strong>–
                <strong className="text-slate-900">
                  {Math.min(startIdx + ITEMS_PER_PAGE, filteredOrders.length)}
                </strong>{" "}
                dari{" "}
                <strong className="text-slate-900">
                  {filteredOrders.length}
                </strong>{" "}
                transaksi
              </p>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="h-9 cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 hover:border-[#072c4d] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Sebelumnya
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setCurrentPage(pageNum)}
                      className={`h-9 min-w-[36px] cursor-pointer rounded-xl px-2.5 text-xs font-extrabold ${pageNum === safePage
                        ? "bg-[#072c4d] text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-[#072c4d]"
                        }`}
                    >
                      {pageNum}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  className="h-9 cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 hover:border-[#072c4d] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Modal Lightbox Lihat Foto Bukti Pembayaran */}
      {proofOrder && proofOrder.proofUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Bukti Pembayaran Peserta"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3.5">
              <div>
                <p className="font-mono text-xs font-extrabold text-[#072c4d]">
                  #{proofOrder.invoiceNo} •{" "}
                  {proofOrder.totalAmount === 0
                    ? "Rp 0 (Klaim Gratis)"
                    : formatRupiah(proofOrder.totalAmount)}
                </p>
                <h3 className="mt-0.5 text-base font-extrabold text-slate-900">
                  {proofOrder.totalAmount === 0
                    ? `Bukti Syarat Klaim Gratis — ${proofOrder.userName}`
                    : `Bukti Bayar — ${proofOrder.userName}`}
                </h3>
                {proofOrder.userNote && (
                  <p className="mt-0.5 text-xs text-slate-600">
                    Catatan Peserta: <strong>{proofOrder.userNote}</strong>
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setProofOrder(null)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-2">
              <img
                src={proofOrder.proofUrl}
                alt={`Bukti pembayaran ${proofOrder.invoiceNo}`}
                className="mx-auto max-h-[60vh] w-auto rounded-xl object-contain"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setProofOrder(null)}
                className="h-10 cursor-pointer rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Tutup
              </button>
              {proofOrder.status !== "PAID" && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const target = proofOrder;
                      setProofOrder(null);
                      setRejectTarget(target);
                      setRejectReason("");
                      setRejectError("");
                    }}
                    className="h-10 cursor-pointer rounded-xl border border-red-300 bg-red-50 px-4 text-xs font-extrabold text-red-800 hover:bg-red-100"
                  >
                    Tolak Bukti
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const id = proofOrder.id;
                      setProofOrder(null);
                      await onApproveOrder(id);
                    }}
                    className="h-10 cursor-pointer rounded-xl bg-emerald-600 px-5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-700"
                  >
                    {proofOrder.totalAmount === 0
                      ? "Accept & Buka Akses Tryout Gratis"
                      : "Accept & Kirim Invoice ke Chat"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Alasan Penolakan Pembayaran */}
      {rejectTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tolak Verifikasi Pembayaran"
          onKeyDown={preventEnterSubmitOnInputs}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-extrabold text-slate-900">
              {rejectTarget.totalAmount === 0
                ? `Tolak Klaim Gratis #${rejectTarget.invoiceNo}`
                : `Tolak Pembayaran #${rejectTarget.invoiceNo}`}
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Alasan penolakan ini akan tercatat di riwayat Billing dan otomatis
              dikirim ke ruang Chat <strong>{rejectTarget.userName}</strong>.
            </p>

            <div className="mt-4">
              <label
                htmlFor="reject-reason-input"
                className="block text-xs font-bold text-slate-700"
              >
                Alasan Penolakan <span className="text-red-600">*</span>
              </label>
              <textarea
                id="reject-reason-input"
                rows={3}
                value={rejectReason}
                onChange={(e) => {
                  setRejectReason(e.target.value);
                  if (rejectError) setRejectError("");
                }}
                placeholder="Contoh: Nominal pada struk belum sesuai atau gambar bukti terpotong."
                className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:outline-none ${rejectError
                  ? "border-red-500 bg-red-50/40"
                  : "border-slate-300 focus:border-[#072c4d]"
                  }`}
              />
              {rejectError && (
                <p className="mt-1 text-[11px] font-bold text-red-600">
                  {rejectError}
                </p>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="h-10 cursor-pointer rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                className="h-10 cursor-pointer rounded-xl bg-red-600 px-5 text-xs font-extrabold text-white hover:bg-red-700"
              >
                Konfirmasi Tolak
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Preview & Unduh PDF Invoice Resmi */}
      {invoiceOrder && (
        <InvoicePreviewModal
          order={invoiceOrder}
          onClose={() => setInvoiceOrder(null)}
        />
      )}
    </div>
  );
}
