"use client";

import { useMemo, useState } from "react";
import {
  formatBillingDateOnly,
  formatBillingDateTime,
  formatPlanDurationLabel,
  formatRupiah,
  isLifetimeDate,
  isLifetimeDuration,
  type AdminOrderItem,
} from "@/components/billing/billing-types";
import { downloadOfficialInvoicePdf } from "@/lib/invoice-pdf";
import { getWebsiteBaseUrl } from "@/lib/member-id-card-pdf";
import { generateQrMatrix } from "@/lib/qr-matrix";

function ReceiptQrCode({ url }: { url: string }) {
  const matrix = useMemo(() => generateQrMatrix(url), [url]);
  const count = matrix.length;
  const quiet = 2;
  const view = count + quiet * 2;

  return (
    <svg
      viewBox={`0 0 ${view} ${view}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label="QR Code Verifikasi ABDI Institute"
      className="h-24 w-24 shrink-0 rounded-2xl border border-[#0c4f82]/30 bg-white p-1.5 shadow-2xs"
    >
      <rect width={view} height={view} fill="#ffffff" />
      {matrix.map((row, r) =>
        row.map((dark, c) =>
          dark ? (
            <rect
              key={`${r}-${c}`}
              x={c + quiet}
              y={r + quiet}
              width={1}
              height={1}
              fill="#072c4d"
            />
          ) : null,
        ),
      )}
    </svg>
  );
}

export function InvoicePreviewModal({
  order,
  onClose,
}: {
  order: AdminOrderItem;
  onClose: () => void;
}) {
  const [downloading, setDownloading] = useState(false);
  const websiteUrl = getWebsiteBaseUrl();

  function handleDownload() {
    setDownloading(true);
    try {
      downloadOfficialInvoicePdf(order);
    } finally {
      setDownloading(false);
    }
  }

  const startDateLabel = formatBillingDateOnly(
    order.subscriptionStartsAtIso || order.verifiedAtIso || order.createdAtIso,
  );
  const endDateLabel = formatBillingDateOnly(order.subscriptionEndsAtIso);
  const issuedDateTime = formatBillingDateTime(
    order.verifiedAtIso || order.createdAtIso,
  );

  // Tepi bawah struk bergerigi (scalloped edge) dengan garis biru halus di tepi lengkungnya
  const scallopPath =
    "M0,0 L400,0 L400,6 L388,6 A13,13 0 0,0 362,6 L338,6 A13,13 0 0,0 312,6 L288,6 A13,13 0 0,0 262,6 L238,6 A13,13 0 0,0 212,6 L188,6 A13,13 0 0,0 162,6 L138,6 A13,13 0 0,0 112,6 L88,6 A13,13 0 0,0 62,6 L38,6 A13,13 0 0,0 12,6 L0,6 Z";
  const scallopStrokePath =
    "M400,6 L388,6 A13,13 0 0,0 362,6 L338,6 A13,13 0 0,0 312,6 L288,6 A13,13 0 0,0 262,6 L238,6 A13,13 0 0,0 212,6 L188,6 A13,13 0 0,0 162,6 L138,6 A13,13 0 0,0 112,6 L88,6 A13,13 0 0,0 62,6 L38,6 A13,13 0 0,0 12,6 L0,6";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Invoice Resmi ${order.invoiceNo}`}
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[94vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-slate-100 p-4 shadow-2xl sm:p-6">
        {/* Bar Kontrol Atas Modal */}
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
              Pratinjau Struk Invoice
            </h2>
            <p className="text-[11px] text-slate-500">
              Siap diunduh dalam format PDF struk modern
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau invoice"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white text-sm font-bold text-slate-700 shadow-2xs hover:bg-slate-200"
          >
            ✕
          </button>
        </div>

        {/* ==================== KARTU STRUK TIKET PUTIH BERSIH ==================== */}
        <div className="mx-auto max-w-[400px] drop-shadow-[0_14px_30px_rgba(7,44,77,0.1)]">
          {/* Badan Utama Struk */}
          <div className="rounded-t-3xl border-t border-r border-l border-[#0c4f82]/35 bg-white">
            {/* 1. Puncak Struk (Ikon Sukses + Ucapan + Brand) */}
            <div className="px-6 pt-7 pb-5 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#0c4f82]/25 bg-sky-50/70 shadow-2xs">
                <svg
                  className="h-7 w-7 text-emerald-600"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>

              <h3 className="mt-3.5 text-xl font-black tracking-tight text-slate-900">
                Pembayaran Lunas!
              </h3>
              <p className="mt-1 text-xs font-medium text-slate-500">
                Paket Pro ABDI Institute Anda telah resmi diaktifkan
              </p>
            </div>

            {/* Garis Putus-Putus Biru #0c4f82 + Sobekan Kiri-Kanan */}
            <div className="relative flex items-center py-2">
              <span
                aria-hidden="true"
                className=" -ml-px h-6 w-3.5 shrink-0 rounded-r-full border-y border-r border-[#0c4f82]/35 bg-slate-100"
              />
              <div className="mx-3 w-full border-t-2 border-dashed border-[#0c4f82]/40" />
              <span
                aria-hidden="true"
                className="-mr-px h-6 w-3.5 shrink-0 rounded-l-full border-y border-l border-[#0c4f82]/35 bg-slate-100"
              />
            </div>

            {/* 2. Grid 2 Kolom Rincian Transaksi */}
            <div className="space-y-4 px-6 pt-4 pb-5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                    No. Invoice
                  </p>
                  <p className="mt-0.5 truncate font-mono text-xs font-extrabold text-slate-900">
                    #{order.invoiceNo}
                  </p>
                </div>

                <div className="min-w-0 text-right">
                  <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                    Total Nominal
                  </p>
                  <div className="mt-0.5 flex items-center justify-end gap-1.5">
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-black text-emerald-800">
                      LUNAS
                    </span>
                    <span className="text-sm font-black text-slate-900">
                      {formatRupiah(order.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                    Tanggal &amp; Waktu
                  </p>
                  <p className="mt-0.5 font-bold text-slate-800">
                    {issuedDateTime}
                  </p>
                </div>

                <div className="min-w-0 text-right">
                  <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                    Metode Bayar
                  </p>
                  <p className="mt-0.5 truncate font-bold text-slate-800">
                    {order.paymentMethodName || "Aktivasi Admin"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                    Paket Langganan
                  </p>
                  <p className="mt-0.5 font-extrabold text-slate-900">
                    {order.planName} ({formatPlanDurationLabel(order.planDurationDays)})
                  </p>
                </div>

                <div className="min-w-0 text-right">
                  <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                    Masa Aktif
                  </p>
                  <p className="mt-0.5 font-bold text-slate-800">
                    {isLifetimeDuration(order.planDurationDays) ||
                    isLifetimeDate(order.subscriptionEndsAtIso)
                      ? "Lifetime Access"
                      : order.subscriptionEndsAtIso
                        ? `${startDateLabel} – ${endDateLabel}`
                        : startDateLabel}
                  </p>
                </div>
              </div>

              {/* 3. Kotak Pill Identitas Peserta (Pengganti Kotak Kartu di Referensi) */}
              <div className="flex items-center gap-3 rounded-2xl border border-[#0c4f82]/30 bg-slate-50/85 px-3.5 py-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo.webp"
                  alt="ABDI Institute"
                  width={40}
                  height={40}
                  className="h-10 w-10 shrink-0 rounded-full bg-[#072c4d] object-contain p-0.5 shadow-2xs ring-1 ring-[#D7AE46]/45"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-extrabold text-slate-900">
                    {order.userName}
                  </p>
                  <p className="truncate text-[11px] font-medium text-slate-500">
                    {order.userEmail}
                    {order.userWhatsapp ? ` • +${order.userWhatsapp}` : ""}
                  </p>
                  <p className="truncate text-[10px] font-semibold text-slate-400">
                    Verifikasi: {order.verifiedByName || "Administrator"}
                  </p>
                </div>
              </div>

              {order.userNote && (
                <div className="rounded-xl border border-[#0c4f82]/25 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                  <strong className="text-slate-800">Catatan: </strong>
                  {order.userNote}
                </div>
              )}
            </div>

            {/* Garis Putus-Putus Biru #0c4f82 Kedua */}
            <div className="px-5">
              <div className="border-t-2 border-dashed border-[#0c4f82]/40" />
            </div>

            {/* 4. Bagian Bawah: QR Code + Keterangan Sah Elektronik */}
            <div className="flex flex-col items-center px-6 pt-5 pb-3 text-center">
              <ReceiptQrCode url={websiteUrl} />
              <p className="mt-2.5 text-[11px] font-extrabold text-slate-800">
                Dokumen Elektronik Sah • ABDI INSTITUTE
              </p>
              <p className="mt-0.5 text-[10px] font-medium text-slate-400">
                {websiteUrl}
              </p>
            </div>
          </div>

          {/* Tepi Bawah Bergerigi (Scalloped Receipt Edge) */}
          <svg
            viewBox="0 0 400 20"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="block h-5 w-full"
          >
            <path d={scallopPath} fill="#ffffff" />
            <path
              d="M0.5,0 L0.5,6 M399.5,0 L399.5,6"
              stroke="rgba(12,79,130,0.35)"
              strokeWidth="1"
              fill="none"
            />
            <path
              d={scallopStrokePath}
              stroke="rgba(12,79,130,0.35)"
              strokeWidth="1.2"
              fill="none"
            />
          </svg>
        </div>

        {/* Tombol Aksi Modal */}
        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-10 cursor-pointer rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Tutup
          </button>
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownload}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-[#072c4d] px-5 text-xs font-extrabold text-white shadow-sm hover:bg-[#04182b] disabled:opacity-60"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>
              {downloading ? "Menyiapkan PDF..." : "Download Struk Invoice (PDF)"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
