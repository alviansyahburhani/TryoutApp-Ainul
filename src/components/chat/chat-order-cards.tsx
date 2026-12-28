"use client";

import { useState } from "react";
import Link from "next/link";
import {
  formatBillingDateOnly,
  formatPlanDurationLabel,
  formatRupiah,
  getOrderStatusBadge,
  isLifetimeDate,
  isLifetimeDuration,
  type AdminOrderItem,
} from "@/components/billing/billing-types";
import { formatChatTimeShort, type ChatMessageItem } from "@/components/chat/chat-types";

export function ActiveOrderTopStrip({
  order,
  viewerRole,
  onOpenProof,
  onOpenInvoice,
  onUploadProof,
  onApproveOrder,
  onRequestRejectOrder,
}: {
  order: AdminOrderItem;
  viewerRole: "ADMIN" | "PARTICIPANT";
  onOpenProof: (url: string, caption?: string) => void;
  onOpenInvoice: (order: AdminOrderItem) => void;
  onUploadProof?: (order: AdminOrderItem) => void;
  onApproveOrder?: (orderId: string) => void;
  onRequestRejectOrder?: (order: AdminOrderItem) => void;
}) {
  const [payInfoOpen, setPayInfoOpen] = useState(false);
  const [copiedAccount, setCopiedAccount] = useState(false);
  const badge = getOrderStatusBadge(order.status);
  const isFreeClaim = order.totalAmount === 0;

  async function handleCopyAccount() {
    if (!order.paymentAccountNumber) return;
    try {
      await navigator.clipboard.writeText(order.paymentAccountNumber);
      setCopiedAccount(true);
      setTimeout(() => setCopiedAccount(false), 2000);
    } catch {
      // Abaikan jika clipboard diblokir browser
    }
  }

  return (
    <>
      <div
        className={`border-b px-4 py-3 text-xs sm:px-5 ${
          order.status === "REJECTED"
            ? "border-red-200 bg-red-50/80"
            : order.status === "WAITING_VERIFICATION"
              ? "border-amber-200 bg-amber-50/80"
              : "border-sky-200 bg-sky-50/75"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-extrabold text-[#072c4d]">
                #{order.invoiceNo}
              </span>
              {isFreeClaim && (
                <span className="inline-block rounded-md border border-slate-300 bg-slate-200 px-2 py-0.5 text-[9px] font-black tracking-wider text-slate-800 uppercase">
                  Klaim Gratis (Syarat)
                </span>
              )}
              <span
                className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold whitespace-nowrap ${badge.className}`}
              >
                {badge.label}
              </span>
              <span className="font-bold text-slate-800">
                {order.planName} (
                {isFreeClaim
                  ? "Rp 0 • Gratis"
                  : formatRupiah(order.totalAmount)}
                )
              </span>
            </div>

            <p className="mt-1 text-[11px] font-medium text-slate-600">
              {viewerRole === "PARTICIPANT" ? (
                order.status === "PENDING" ? (
                  <>
                    Sudah transfer? Klik{" "}
                    <strong className="text-amber-900">
                      Upload Bukti Bayar
                    </strong>{" "}
                    di kanan atau lewat ikon galeri di bawah agar status berubah
                    menjadi{" "}
                    <strong className="text-amber-900">Menunggu Accept</strong>.
                  </>
                ) : order.status === "REJECTED" ? (
                  <>
                    Bukti sebelumnya belum disetujui
                    {order.rejectReason ? ` ("${order.rejectReason}")` : ""}.
                    Klik{" "}
                    <strong className="text-red-800">Upload Ulang Bukti</strong>{" "}
                    untuk memperbaiki.
                  </>
                ) : isFreeClaim ? (
                  <>
                    Bukti persyaratan klaim gratis Anda sudah diterima dan sedang
                    diperiksa oleh Admin.
                  </>
                ) : (
                  <>
                    Bukti pembayaran Anda sudah diterima dan sedang diperiksa
                    oleh Admin.
                  </>
                )
              ) : order.status === "WAITING_VERIFICATION" ? (
                isFreeClaim ? (
                  <>
                    Peserta telah mengirim foto bukti syarat klaim gratis.
                    Silakan periksa lalu klik{" "}
                    <strong className="text-emerald-800">Accept</strong> untuk
                    membuka akses paket tryout terkait.
                  </>
                ) : (
                  <>
                    Peserta telah mengirim foto bukti bayar. Silakan periksa lalu
                    klik <strong className="text-emerald-800">Accept</strong>{" "}
                    untuk mengaktifkan paket &amp; menerbitkan Invoice PDF.
                  </>
                )
              ) : (
                <>
                  Peserta sedang dalam masa batas waktu pembayaran 24 jam (
                  {order.paymentMethodName || "Manual"}).
                </>
              )}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {viewerRole === "PARTICIPANT" && order.status === "PENDING" && (
              <>
                <button
                  type="button"
                  onClick={() => setPayInfoOpen(true)}
                  className="h-8 cursor-pointer rounded-xl border border-[#072c4d] bg-white px-3 text-[11px] font-extrabold whitespace-nowrap text-[#072c4d] transition hover:bg-sky-50"
                >
                  Lihat Rekening / QRIS
                </button>
                {onUploadProof && (
                  <button
                    type="button"
                    onClick={() => onUploadProof(order)}
                    className="h-8 cursor-pointer rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-3.5 text-[11px] font-extrabold whitespace-nowrap text-[#04182b] shadow-2xs transition hover:brightness-105"
                  >
                    Upload Bukti Bayar
                  </button>
                )}
              </>
            )}

            {order.proofUrl && (
              <button
                type="button"
                onClick={() =>
                  onOpenProof(
                    order.proofUrl!,
                    isFreeClaim
                      ? `Bukti Syarat Klaim Gratis #${order.invoiceNo} — ${order.userName}`
                      : `Bukti Pembayaran #${order.invoiceNo} — ${order.userName}`,
                  )
                }
                className="h-8 cursor-pointer rounded-xl border border-slate-300 bg-white px-3 text-[11px] font-extrabold whitespace-nowrap text-slate-800 transition hover:bg-slate-50"
              >
                {isFreeClaim ? "Lihat Bukti Syarat" : "Lihat Bukti"}
              </button>
            )}

            {viewerRole === "PARTICIPANT" &&
              (order.status === "WAITING_VERIFICATION" ||
                order.status === "REJECTED") &&
              onUploadProof && (
                <button
                  type="button"
                  onClick={() => onUploadProof(order)}
                  className={`h-8 cursor-pointer rounded-xl px-3 text-[11px] font-extrabold whitespace-nowrap transition ${
                    order.status === "REJECTED"
                      ? "bg-[#072c4d] text-white shadow-2xs hover:bg-[#04182b]"
                      : "border border-[#072c4d] bg-white text-[#072c4d] hover:bg-sky-50"
                  }`}
                >
                  {order.status === "REJECTED"
                    ? "Upload Ulang Bukti"
                    : "Ganti Bukti"}
                </button>
              )}

            {viewerRole === "ADMIN" &&
              (order.status === "WAITING_VERIFICATION" ||
                order.status === "PENDING") && (
                <>
                  {onRequestRejectOrder && (
                    <button
                      type="button"
                      onClick={() => onRequestRejectOrder(order)}
                      className="h-8 cursor-pointer rounded-xl border border-red-300 bg-red-50 px-3 text-[11px] font-extrabold whitespace-nowrap text-red-800 transition hover:bg-red-100"
                    >
                      Tolak
                    </button>
                  )}
                  {onApproveOrder && (
                    <button
                      type="button"
                      onClick={() => onApproveOrder(order.id)}
                      className="h-8 cursor-pointer rounded-xl bg-emerald-600 px-3.5 text-[11px] font-extrabold whitespace-nowrap text-white shadow-2xs transition hover:bg-emerald-700"
                    >
                      Accept (Setujui)
                    </button>
                  )}
                </>
              )}

            {order.status === "PAID" && !isFreeClaim && (
              <button
                type="button"
                onClick={() => onOpenInvoice(order)}
                className="h-8 cursor-pointer rounded-xl bg-[#072c4d] px-3 text-[11px] font-extrabold whitespace-nowrap text-white transition hover:bg-[#04182b]"
              >
                Invoice (PDF)
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Modal Detail Rekening / QRIS Praktis Tanpa Keluar dari Ruang Chat */}
      {payInfoOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tujuan Pembayaran Pesanan"
          className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3.5">
              <div>
                <p className="font-mono text-xs font-extrabold text-[#072c4d]">
                  #{order.invoiceNo}
                </p>
                <h3 className="mt-0.5 text-base font-extrabold text-slate-900">
                  Tujuan Pembayaran — {order.paymentMethodName || "Transfer"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPayInfoOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-[11px] font-bold text-slate-500 uppercase">
                  Nominal Tagihan
                </p>
                <p className="mt-0.5 text-lg font-black text-[#9A701C]">
                  {formatRupiah(order.totalAmount)}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600">
                  Paket: <strong>{order.planName}</strong> (
                  {formatPlanDurationLabel(order.planDurationDays)})
                </p>
              </div>

              {order.paymentAccountNumber && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50/60 p-3.5">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-slate-500 uppercase">
                      Nomor Rekening / Tujuan
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-black text-[#072c4d]">
                      {order.paymentAccountNumber}
                    </p>
                    {order.paymentAccountName && (
                      <p className="text-[11px] font-semibold text-slate-700">
                        a.n. {order.paymentAccountName}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyAccount}
                    className="h-9 shrink-0 cursor-pointer rounded-xl bg-[#072c4d] px-3.5 text-xs font-extrabold text-white hover:bg-[#04182b]"
                  >
                    {copiedAccount ? "Tersalin" : "Salin"}
                  </button>
                </div>
              )}

              {order.paymentQrisImageUrl && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-center">
                  <p className="mb-2 text-[11px] font-extrabold text-slate-700">
                    Scan Kode QRIS Berikut
                  </p>
                  <img
                    src={order.paymentQrisImageUrl}
                    alt={`QRIS ${order.paymentMethodName || ""}`}
                    className="mx-auto max-h-64 w-auto rounded-xl border border-slate-200 bg-white p-2 object-contain"
                  />
                </div>
              )}

              {order.paymentInstructions && (
                <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-[11px] font-medium text-amber-950">
                  {order.paymentInstructions}
                </p>
              )}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setPayInfoOpen(false)}
                className="h-10 cursor-pointer rounded-xl bg-[#072c4d] px-5 text-xs font-extrabold text-white hover:bg-[#04182b]"
              >
                Mengerti, Kembali ke Chat
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function SystemOrderBubbleCard({
  msg,
  onOpenInvoice,
}: {
  msg: ChatMessageItem;
  onOpenInvoice: (order: AdminOrderItem) => void;
}) {
  const order = msg.order;
  const rawBody = msg.body || "";

  if (!order) {
    return (
      <div className="my-2 flex justify-center">
        <div className="max-w-lg rounded-2xl border border-slate-200 bg-slate-100/90 px-4 py-2.5 text-center text-xs font-semibold text-slate-700">
          <p className="whitespace-pre-line">{rawBody}</p>
          <p className="mt-1 text-[10px] text-slate-400">
            {formatChatTimeShort(msg.createdAtIso)}
          </p>
        </div>
      </div>
    );
  }

  const isFreeClaim = order.totalAmount === 0;
  const isApprovalMsg =
    rawBody.startsWith("Pembayaran Disetujui") ||
    rawBody.startsWith("Klaim Akses Gratis Disetujui") ||
    rawBody.startsWith("Paket Pro Diaktifkan") ||
    rawBody.startsWith("Aktivasi Paket Pro oleh Admin");
  const isRejectMsg =
    rawBody.startsWith("Verifikasi Pembayaran Ditolak") ||
    rawBody.startsWith("Verifikasi Syarat Klaim Gratis Ditolak");

  // 1. Kartu Invoice Resmi LUNAS / Klaim Gratis Disetujui (Tema Silver Slate)
  if (isApprovalMsg && order.status === "PAID") {
    return (
      <div className="my-3 flex justify-center">
        <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-300 bg-gradient-to-br from-slate-100 via-white to-slate-50 shadow-xs">
          <div className="flex items-center justify-between gap-2 border-b border-slate-700 bg-[linear-gradient(135deg,#1E293B_0%,#334155_100%)] px-4 py-2.5 text-white">
            <div className="flex items-center gap-2">
              <svg
                className="h-4 w-4 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <span className="text-xs font-extrabold">
                {isFreeClaim
                  ? "Klaim Akses Gratis Disetujui • AKTIF"
                  : "Pembayaran Disetujui • LUNAS"}
              </span>
            </div>
            <span className="font-mono text-[11px] font-bold text-slate-200">
              #{order.invoiceNo}
            </span>
          </div>

          <div className="space-y-2 p-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">Paket Aktif</span>
              <span className="font-extrabold text-slate-900">
                {order.planName} ({formatPlanDurationLabel(order.planDurationDays)})
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">
                {isFreeClaim ? "Jenis Akses" : "Total Pembayaran"}
              </span>
              <span className="font-black text-slate-800">
                {isFreeClaim
                  ? "Rp 0 (Tryout Gratis)"
                  : formatRupiah(order.totalAmount)}
              </span>
            </div>
            {order.subscriptionEndsAtIso && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Berlaku Sampai</span>
                <span className="font-bold text-slate-800">
                  {isLifetimeDuration(order.planDurationDays) ||
                    isLifetimeDate(order.subscriptionEndsAtIso)
                    ? "Lifetime Access"
                    : formatBillingDateOnly(order.subscriptionEndsAtIso)}
                </span>
              </div>
            )}

            <div className="pt-2">
              {isFreeClaim ? (
                <Link
                  href="/dashboard/tryouts"
                  className="flex h-9 w-full items-center justify-center gap-2 rounded-xl bg-[#1E293B] px-4 text-xs font-extrabold text-white shadow-2xs transition hover:bg-[#0F172A]"
                >
                  <span>Buka Menu Simulasi Tryout</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenInvoice(order)}
                  className="flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#072c4d] px-4 text-xs font-extrabold text-white shadow-2xs transition hover:bg-[#04182b]"
                >
                  <svg
                    className="h-4 w-4 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    aria-hidden="true"
                  >
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="12" y1="18" x2="12" y2="12" />
                    <polyline points="9 15 12 18 15 15" />
                  </svg>
                  <span>Lihat &amp; Download Invoice (PDF)</span>
                </button>
              )}
            </div>

            <p className="text-right text-[10px] text-slate-400">
              {formatChatTimeShort(msg.createdAtIso)}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // 2. Kartu Penolakan Bukti Pembayaran / Klaim Gratis
  if (isRejectMsg) {
    return (
      <div className="my-3 flex justify-center">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-red-50/80 p-4 text-xs text-red-950 shadow-2xs">
          <div className="flex items-center justify-between gap-2 border-b border-red-200/80 pb-2">
            <span className="font-extrabold text-red-800">
              {isFreeClaim
                ? "Verifikasi Syarat Klaim Gratis Ditolak"
                : "Verifikasi Pembayaran Ditolak"}
            </span>
            <span className="font-mono text-[11px] font-bold text-red-700">
              #{order.invoiceNo}
            </span>
          </div>
          <p className="mt-2 whitespace-pre-line text-slate-800">{rawBody}</p>
          <p className="mt-1.5 text-right text-[10px] text-slate-400">
            {formatChatTimeShort(msg.createdAtIso)}
          </p>
        </div>
      </div>
    );
  }

  // 3. Kartu Ringkasan Pesanan Baru Dibuat (Checkout)
  const statusMeta = getOrderStatusBadge(order.status);
  return (
    <div className="my-3 flex justify-center">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-4 text-xs shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div>
            <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              Ringkasan Pesanan
            </p>
            <p className="font-mono font-extrabold text-[#072c4d]">
              #{order.invoiceNo}
            </p>
          </div>
          <span
            className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold whitespace-nowrap ${statusMeta.className}`}
          >
            {statusMeta.label}
          </span>
        </div>

        <div className="mt-2.5 space-y-1 text-slate-700">
          <p>
            Paket: <strong>{order.planName}</strong> (
            {formatPlanDurationLabel(order.planDurationDays)})
          </p>
          <p>
            Nominal:{" "}
            <strong className="text-[#9A701C]">
              {formatRupiah(order.totalAmount)}
            </strong>
          </p>
          {order.paymentMethodName && (
            <p>
              Metode Tujuan: <strong>{order.paymentMethodName}</strong>
              {order.paymentAccountNumber
                ? ` (${order.paymentAccountNumber})`
                : ""}
            </p>
          )}
        </div>

        {order.status === "PAID" && !isFreeClaim && (
          <button
            type="button"
            onClick={() => onOpenInvoice(order)}
            className="mt-3 flex h-8 w-full cursor-pointer items-center justify-center rounded-xl bg-[#072c4d] px-3 text-[11px] font-extrabold text-white transition hover:bg-[#04182b]"
          >
            Lihat Invoice Resmi (PDF)
          </button>
        )}

        <p className="mt-2 text-right text-[10px] text-slate-400">
          {formatChatTimeShort(msg.createdAtIso)}
        </p>
      </div>
    </div>
  );
}
