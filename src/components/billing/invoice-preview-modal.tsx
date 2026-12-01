"use client";

import { useMemo, useState } from "react";
import {
  formatBillingDateOnly,
  formatBillingDateTime,
  formatRupiah,
  type AdminOrderItem,
} from "@/components/billing/billing-types";
import { downloadOfficialInvoicePdf } from "@/lib/invoice-pdf";
import { getWebsiteBaseUrl } from "@/lib/member-id-card-pdf";
import { generateQrMatrix } from "@/lib/qr-matrix";

function MiniInvoiceQr({ url }: { url: string }) {
  const matrix = useMemo(() => generateQrMatrix(url), [url]);
  const count = matrix.length;
  const quiet = 2;
  const view = count + quiet * 2;

  return (
    <svg
      viewBox={`0 0 ${view} ${view}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label="QR Code Website"
      className="h-18 w-18 shrink-0 rounded-xl border border-slate-200 bg-white p-1"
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
              fill="#04182b"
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Invoice Resmi ${order.invoiceNo}`}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-center justify-between pb-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Pratinjau Invoice Resmi
            </h2>
            <p className="text-xs text-slate-500">
              Dokumen bukti pembayaran &amp; aktivasi paket peserta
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

        {/* Lembar Invoice */}
        <div className="overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm">
          {/* Header Biru */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[linear-gradient(135deg,#0c4f82_0%,#072c4d_60%,#04182b_100%)] px-6 py-5 text-white">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f04e18] text-sm font-black text-white">
                TA
              </span>
              <div>
                <p className="text-base font-extrabold tracking-tight">
                  TRYOUT APP
                </p>
                <p className="text-[11px] text-sky-200">
                  Bukti Pembayaran &amp; Aktivasi Paket Resmi
                </p>
              </div>
            </div>

            <div className="text-right">
              <p className="text-base font-black tracking-wide">
                INVOICE RESMI
              </p>
              <p className="font-mono text-xs font-bold text-sky-200">
                #{order.invoiceNo}
              </p>
            </div>
          </div>

          <div className="space-y-4 p-6 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-extrabold text-emerald-900">
                ✓ LUNAS (PAID)
              </span>
              <span className="font-semibold text-slate-500">
                Tanggal Terbit:{" "}
                <strong className="text-slate-800">
                  {formatBillingDateTime(
                    order.verifiedAtIso || order.createdAtIso,
                  )}
                </strong>
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
                <p className="text-[10px] font-extrabold tracking-wider text-slate-500 uppercase">
                  Diterbitkan Untuk Peserta
                </p>
                <p className="mt-1 text-sm font-extrabold text-slate-900">
                  {order.userName}
                </p>
                <p className="text-slate-600">{order.userEmail}</p>
                <p className="mt-0.5 text-slate-600">
                  WA: {order.userWhatsapp ? `+${order.userWhatsapp}` : "-"}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
                <p className="text-[10px] font-extrabold tracking-wider text-slate-500 uppercase">
                  Informasi Verifikasi
                </p>
                <p className="mt-1 font-bold text-slate-900">
                  Metode:{" "}
                  {order.paymentMethodName || "Aktivasi Langsung Admin"}
                </p>
                <p className="mt-0.5 text-slate-600">
                  Diverifikasi: {order.verifiedByName || "Administrator"}
                </p>
                <p className="mt-0.5 font-bold text-[#0c4f82]">
                  Masa Aktif:{" "}
                  {formatBillingDateOnly(
                    order.subscriptionStartsAtIso || order.verifiedAtIso,
                  )}{" "}
                  s/d {formatBillingDateOnly(order.subscriptionEndsAtIso)}
                </p>
              </div>
            </div>

            {/* Tabel Item Paket */}
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#072c4d] text-[11px] font-extrabold text-white uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Deskripsi Paket</th>
                    <th className="px-4 py-2.5">Durasi</th>
                    <th className="px-4 py-2.5 text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="bg-white">
                    <td className="px-4 py-3.5">
                      <p className="font-extrabold text-slate-900">
                        {order.planName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Full akses modul PDF, simulasi CAT, &amp; ID Card Pro
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-bold text-slate-700">
                      {order.planDurationDays} Hari
                    </td>
                    <td className="px-4 py-3.5 text-right font-extrabold text-[#072c4d]">
                      {formatRupiah(order.totalAmount)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Catatan pada Invoice (jika ada) */}
            {order.userNote && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-700">
                <span className="font-extrabold text-slate-900">
                  Catatan Invoice:{" "}
                </span>
                <span>{order.userNote}</span>
              </div>
            )}

            {/* Total Nominal */}
            <div className="flex justify-end">
              <div className="flex items-center justify-between gap-6 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3">
                <span className="font-extrabold text-[#072c4d]">
                  TOTAL PEMBAYARAN
                </span>
                <span className="text-base font-black text-[#f04e18]">
                  {formatRupiah(order.totalAmount)}
                </span>
              </div>
            </div>

            {/* Footer QR */}
            <div className="flex items-center gap-3.5 border-t border-slate-200 pt-4">
              <MiniInvoiceQr url={websiteUrl} />
              <div className="text-[11px] leading-relaxed text-slate-600">
                <p className="font-extrabold text-slate-900">
                  Dokumen Bukti Lunas Elektronik Sah
                </p>
                <p>
                  Diterbitkan otomatis oleh sistem Tryout App setelah verifikasi
                  Administrator dan berlaku tanpa tanda tangan basah.
                </p>
              </div>
            </div>
          </div>
        </div>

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
              {downloading ? "Menyiapkan PDF..." : "Download Invoice (PDF)"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
