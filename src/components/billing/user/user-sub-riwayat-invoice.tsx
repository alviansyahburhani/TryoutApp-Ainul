"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  formatBillingDateOnly,
  formatBillingDateTime,
  formatPlanDurationLabel,
  formatRupiah,
  getOrderStatusBadge,
  isLifetimeDate,
  isLifetimeDuration,
  type AdminOrderItem,
} from "@/components/billing/billing-types";
import { InvoicePreviewModal } from "@/components/billing/invoice-preview-modal";
import { OrderProofUploadModal } from "@/components/billing/order-proof-upload-modal";

type ShopeeOrderTab =
  | "ALL"
  | "PROSES_PEMBAYARAN"
  | "MENUNGGU_ACCEPT"
  | "PESANAN_SELESAI"
  | "DIBATALKAN";

const ITEMS_PER_PAGE = 5;

function formatRemainingHms(diffMs: number): string {
  const safeSec = Math.max(0, Math.floor(diffMs / 1000));
  const hrs = Math.floor(safeSec / 3600);
  const mins = Math.floor((safeSec % 3600) / 60);
  const secs = safeSec % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function UserSubRiwayatInvoice({
  orders,
  onCancelOrder,
}: {
  orders: AdminOrderItem[];
  onCancelOrder: (orderId: string) => Promise<void>;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ShopeeOrderTab>("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [invoiceOrder, setInvoiceOrder] = useState<AdminOrderItem | null>(null);
  const [uploadProofOrder, setUploadProofOrder] =
    useState<AdminOrderItem | null>(null);
  const [proofBannerText, setProofBannerText] = useState<string | null>(null);
  const [viewProofUrl, setViewProofUrl] = useState<string | null>(null);
  const [previewQrisOrder, setPreviewQrisOrder] =
    useState<AdminOrderItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const hasPendingOrders = useMemo(
    () => orders.some((o) => o.status === "PENDING"),
    [orders],
  );

  // Detak hitung mundur 1 detik khusus jika ada pesanan di Proses Pembayaran
  useEffect(() => {
    if (!hasPendingOrders) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);

      const newlyExpired = orders.some(
        (o) =>
          o.status === "PENDING" && new Date(o.expiresAtIso).getTime() <= current,
      );
      if (newlyExpired) {
        router.refresh();
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [hasPendingOrders, orders, router]);

  async function copyText(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  }

  const counts = useMemo(() => {
    const proses = orders.filter((o) => o.status === "PENDING").length;
    const menunggu = orders.filter(
      (o) => o.status === "WAITING_VERIFICATION",
    ).length;
    const selesai = orders.filter((o) => o.status === "PAID").length;
    const batal = orders.filter(
      (o) =>
        o.status === "CANCELLED" ||
        o.status === "EXPIRED" ||
        o.status === "REJECTED",
    ).length;
    return {
      ALL: orders.length,
      PROSES_PEMBAYARAN: proses,
      MENUNGGU_ACCEPT: menunggu,
      PESANAN_SELESAI: selesai,
      DIBATALKAN: batal,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      switch (activeTab) {
        case "PROSES_PEMBAYARAN":
          return o.status === "PENDING";
        case "MENUNGGU_ACCEPT":
          return o.status === "WAITING_VERIFICATION";
        case "PESANAN_SELESAI":
          return o.status === "PAID";
        case "DIBATALKAN":
          return (
            o.status === "CANCELLED" ||
            o.status === "EXPIRED" ||
            o.status === "REJECTED"
          );
        default:
          return true;
      }
    });
  }, [orders, activeTab]);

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

  const tabs: { key: ShopeeOrderTab; label: string; count: number }[] = [
    { key: "ALL", label: "Semua", count: counts.ALL },
    {
      key: "PROSES_PEMBAYARAN",
      label: "Proses Pembayaran",
      count: counts.PROSES_PEMBAYARAN,
    },
    {
      key: "MENUNGGU_ACCEPT",
      label: "Menunggu Accept",
      count: counts.MENUNGGU_ACCEPT,
    },
    {
      key: "PESANAN_SELESAI",
      label: "Pesanan Selesai (Invoice)",
      count: counts.PESANAN_SELESAI,
    },
    { key: "DIBATALKAN", label: "Dibatalkan", count: counts.DIBATALKAN },
  ];

  return (
    <div className="space-y-5">
      {proofBannerText && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-950 shadow-2xs"
        >
          <span>{proofBannerText}</span>
          <button
            type="button"
            onClick={() => setProofBannerText(null)}
            className="cursor-pointer rounded-lg px-2 py-1 text-xs font-extrabold hover:bg-black/5"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header & Baris Tab Status Pesanan Ala Shopee */}
      <section className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-4">
          <div>
            <h1 className="text-base font-extrabold text-slate-900 sm:text-lg">
              Pesanan &amp; Invoice Saya
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Pantau batas waktu pembayaran, status verifikasi Admin, dan unduh Invoice resmi pada tab Pesanan Selesai.
            </p>
          </div>

          <Link
            href="/dashboard/billing"
            className="inline-flex h-9 items-center rounded-xl bg-[#072c4d] px-4 text-xs font-extrabold text-white transition hover:bg-[#04182b]"
          >
            Lihat Pilihan Paket
          </Link>
        </div>

        {/* Baris Tab Horizontal Gaya Shopee */}
        <div
          role="tablist"
          aria-label="Filter status pesanan"
          className="flex overflow-x-auto border-t border-slate-100 bg-slate-50/60 px-4"
        >
          {tabs.map((tab) => {
            const selected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setActiveTab(tab.key);
                  setCurrentPage(1);
                }}
                className={`relative flex shrink-0 cursor-pointer items-center gap-2 px-4 py-3.5 text-xs font-extrabold whitespace-nowrap transition ${selected
                  ? "text-[#8A6418]"
                  : "text-slate-600 hover:text-[#072c4d]"
                  }`}
              >
                <span>{tab.label}</span>
                {tab.count > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${selected
                      ? "bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] text-[#04182b]"
                      : "bg-slate-200/90 text-slate-700"
                      }`}
                  >
                    {tab.count}
                  </span>
                )}
                {selected && (
                  <span
                    aria-hidden="true"
                    className="absolute right-2 bottom-0 left-2 h-0.5 rounded-t-full bg-[#D7AE46]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Daftar Kartu Pesanan & Invoice */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white py-16 text-center shadow-2xs">
          <p className="text-sm font-extrabold text-slate-700">
            Belum ada pesanan pada tab{" "}
            {tabs.find((t) => t.key === activeTab)?.label}.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {activeTab === "PESANAN_SELESAI"
              ? "Seluruh Invoice resmi dari pesanan yang telah selesai / disetujui Admin akan tersimpan di tab ini."
              : "Silakan pilih paket langganan Pro di menu Pilihan Paket untuk memulai."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {paginatedOrders.map((o) => {
            const st = getOrderStatusBadge(o.status);
            const remainingMs = new Date(o.expiresAtIso).getTime() - nowMs;
            const isFreeClaim = o.totalAmount === 0;

            return (
              <article
                key={o.id}
                className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xs"
              >
                {/* Header Kartu Pesanan */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono font-extrabold text-[#072c4d]">
                      #{o.invoiceNo}
                    </span>
                    {isFreeClaim && (
                      <span className="rounded-md border border-slate-300 bg-slate-200 px-2 py-0.5 text-[9px] font-black tracking-wider text-slate-800 uppercase">
                        Klaim Gratis
                      </span>
                    )}
                    <span className="text-slate-300">•</span>
                    <span className="font-medium text-slate-500">
                      {o.status === "PAID" && o.verifiedAtIso
                        ? `Selesai: ${formatBillingDateTime(o.verifiedAtIso)}`
                        : `Dibuat: ${formatBillingDateTime(o.createdAtIso)}`}
                    </span>
                  </div>

                  <span
                    className={`rounded-full px-3 py-0.5 text-[10px] font-extrabold uppercase ${st.className}`}
                  >
                    {st.label}
                  </span>
                </div>

                {/* Isi Utama Kartu Pesanan */}
                <div className="space-y-4 p-5 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <h2 className="text-base font-extrabold text-slate-900">
                        {o.planName} ({formatPlanDurationLabel(o.planDurationDays)})
                      </h2>
                      <p className="font-semibold text-slate-600">
                        {isFreeClaim ? "Metode Klaim: " : "Metode Pembayaran: "}
                        <strong className="text-slate-800">
                          {o.paymentMethodName ||
                            (isFreeClaim
                              ? "Verifikasi Syarat Admin"
                              : "Aktivasi Langsung Admin")}
                        </strong>
                      </p>

                      {o.status === "PAID" &&
                        o.subscriptionStartsAtIso &&
                        o.subscriptionEndsAtIso && (
                          <p className="font-bold text-[#0c4f82]">
                            Masa Aktif Paket:{" "}
                            {isLifetimeDuration(o.planDurationDays) ||
                              isLifetimeDate(o.subscriptionEndsAtIso)
                              ? "Lifetime Access"
                              : `${formatBillingDateOnly(o.subscriptionStartsAtIso)} s/d ${formatBillingDateOnly(o.subscriptionEndsAtIso)}`}
                          </p>
                        )}

                      {o.userNote && (
                        <p className="text-slate-500">Catatan: {o.userNote}</p>
                      )}
                    </div>

                    <div className="text-right">
                      <p className="text-[11px] font-semibold text-slate-500">
                        {isFreeClaim ? "Biaya Klaim" : "Total Pesanan"}
                      </p>
                      {isFreeClaim ? (
                        <p className="text-xl font-black text-slate-700">
                          Rp 0 (Gratis)
                        </p>
                      ) : (
                        <p className="text-xl font-black text-[#9A701C]">
                          {formatRupiah(o.totalAmount)}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* ==================== DETAIL KHUSUS PROSES PEMBAYARAN (TIMER 24 JAM + REKENING/QRIS) ==================== */}
                  {o.status === "PENDING" && (
                    <div className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/80 pb-2.5">
                        <span className="font-bold text-amber-950">
                          Batas Waktu Pembayaran (sebelum{" "}
                          {formatBillingDateTime(o.expiresAtIso)})
                        </span>
                        <span className="rounded-lg bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-3 py-1 font-mono text-xs font-black text-[#04182b] shadow-2xs">
                          {remainingMs > 0
                            ? formatRemainingHms(remainingMs)
                            : "00:00:00"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          {o.paymentAccountNumber ? (
                            <>
                              <p className="text-[10px] font-bold text-slate-500 uppercase">
                                Transfer ke {o.paymentMethodName}
                              </p>
                              <p className="mt-0.5 font-mono text-sm font-black text-slate-900">
                                {o.paymentAccountNumber}
                                {o.paymentAccountName
                                  ? ` (a.n. ${o.paymentAccountName})`
                                  : ""}
                              </p>
                            </>
                          ) : (
                            <p className="font-bold text-slate-800">
                              Pembayaran melalui {o.paymentMethodName || "QRIS"}
                            </p>
                          )}
                          {o.paymentInstructions && (
                            <p className="mt-1 text-[11px] text-slate-600">
                              {o.paymentInstructions}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {o.paymentAccountNumber && (
                            <button
                              type="button"
                              onClick={() =>
                                copyText(
                                  `rek-${o.id}`,
                                  o.paymentAccountNumber ?? "",
                                )
                              }
                              className="h-8 cursor-pointer rounded-xl border border-[#072c4d] bg-white px-3 text-[11px] font-extrabold text-[#072c4d] hover:bg-sky-50"
                            >
                              {copiedId === `rek-${o.id}`
                                ? "No. Rek Tersalin"
                                : "Salin No. Rek"}
                            </button>
                          )}
                          {o.paymentQrisImageUrl && (
                            <button
                              type="button"
                              onClick={() => setPreviewQrisOrder(o)}
                              className="h-8 cursor-pointer rounded-xl bg-[#072c4d] px-3 text-[11px] font-extrabold text-white hover:bg-[#04182b]"
                            >
                              Tampilkan Barcode QRIS
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Info Alasan Jika Ditolak Admin */}
                  {o.status === "REJECTED" && o.rejectReason && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-red-900">
                      <span className="font-extrabold">Alasan Penolakan: </span>
                      <span>{o.rejectReason}</span>
                    </div>
                  )}
                </div>

                {/* Footer Aksi Kartu Pesanan */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 bg-slate-50/40 px-5 py-3.5 text-xs">
                  <span className="text-[11px] font-medium text-slate-500">
                    {o.status === "PENDING"
                      ? "Sudah transfer? Klik tombol Upload Bukti Bayar pada kartu pesanan ini."
                      : o.status === "WAITING_VERIFICATION"
                        ? isFreeClaim
                          ? "Bukti syarat klaim gratis Anda sedang diperiksa oleh Admin."
                          : "Bukti pembayaran sedang diperiksa oleh Admin."
                        : o.status === "PAID"
                          ? isFreeClaim
                            ? "Klaim disetujui! Akses paket tryout gratis terkait telah dibuka."
                            : "Pesanan selesai & paket Pro telah aktif."
                          : o.status === "EXPIRED"
                            ? "Pesanan otomatis dibatalkan karena melewati batas waktu 24 jam."
                            : o.status === "REJECTED"
                              ? isFreeClaim
                                ? "Bukti syarat belum sesuai. Klik Upload Ulang Bukti pada kartu ini untuk memperbaiki."
                                : "Bukti pembayaran ditolak. Klik Upload Ulang Bukti pada kartu ini untuk memperbaiki."
                              : "Pesanan tidak dilanjutkan."}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {o.status === "PENDING" && (
                      <>
                        <button
                          type="button"
                          onClick={() => onCancelOrder(o.id)}
                          className="h-9 cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          Batalkan Pesanan
                        </button>
                        {remainingMs > 0 && (
                          <button
                            type="button"
                            onClick={() => setUploadProofOrder(o)}
                            className="inline-flex h-9 cursor-pointer items-center rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-4 text-xs font-extrabold text-[#04182b] shadow-2xs transition hover:brightness-105"
                          >
                            Upload Bukti Bayar
                          </button>
                        )}
                      </>
                    )}

                    {o.status === "WAITING_VERIFICATION" && (
                      <>
                        {o.proofUrl && (
                          <button
                            type="button"
                            onClick={() => setViewProofUrl(o.proofUrl)}
                            className="h-9 cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                          >
                            {isFreeClaim ? "Lihat Bukti Syarat" : "Lihat Bukti Saya"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setUploadProofOrder(o)}
                          className="h-9 cursor-pointer rounded-xl border border-[#072c4d] bg-white px-3.5 text-xs font-extrabold text-[#072c4d] hover:bg-sky-50"
                        >
                          Ganti Bukti
                        </button>
                        <Link
                          href="/dashboard/chat"
                          className="inline-flex h-9 items-center rounded-xl bg-[#072c4d] px-4 text-xs font-extrabold text-white hover:bg-[#04182b]"
                        >
                          Buka Chat Admin
                        </Link>
                      </>
                    )}

                    {o.status === "PAID" &&
                      (isFreeClaim ? (
                        <Link
                          href="/dashboard/tryouts"
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#1E293B] px-4 text-xs font-extrabold text-white shadow-2xs hover:bg-[#0F172A]"
                        >
                          <span>Mulai Kerjakan Tryout</span>
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setInvoiceOrder(o)}
                          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#072c4d] px-4 text-xs font-extrabold text-white shadow-2xs hover:bg-[#04182b]"
                        >
                          <span>Download Invoice (PDF)</span>
                        </button>
                      ))}

                    {o.status === "REJECTED" && (
                      <button
                        type="button"
                        onClick={() => setUploadProofOrder(o)}
                        className="inline-flex h-9 cursor-pointer items-center rounded-xl bg-[#072c4d] px-4 text-xs font-extrabold text-white shadow-2xs hover:bg-[#04182b]"
                      >
                        Upload Ulang Bukti
                      </button>
                    )}

                    {(o.status === "CANCELLED" || o.status === "EXPIRED") && (
                      <Link
                        href={
                          isFreeClaim && o.planId
                            ? `/dashboard/billing?claim=${encodeURIComponent(o.planId)}`
                            : "/dashboard/billing"
                        }
                        className="inline-flex h-9 items-center rounded-xl border border-[#072c4d] bg-white px-4 text-xs font-extrabold text-[#072c4d] hover:bg-sky-50"
                      >
                        {isFreeClaim ? "Klaim Ulang Paket" : "Pesan Ulang Paket"}
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}

          {/* Paginasi 5 Pesanan per Halaman */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-5 py-3.5">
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
                pesanan
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="h-9 cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 disabled:opacity-45"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  className="h-9 cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 disabled:opacity-45"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal Tampilkan Barcode QRIS */}
      {previewQrisOrder && previewQrisOrder.paymentQrisImageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Barcode QRIS Pembayaran"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 text-center shadow-2xl">
            <p className="text-xs font-extrabold text-[#9A701C]">
              Tagihan #{previewQrisOrder.invoiceNo} •{" "}
              {formatRupiah(previewQrisOrder.totalAmount)}
            </p>
            <h3 className="mt-1 text-base font-extrabold text-slate-900">
              Scan Barcode {previewQrisOrder.paymentMethodName}
            </h3>
            <img
              src={previewQrisOrder.paymentQrisImageUrl}
              alt="QRIS Pembayaran"
              className="mx-auto mt-3 max-h-76 w-auto rounded-2xl border border-slate-200 object-contain p-2"
            />
            <button
              type="button"
              onClick={() => setPreviewQrisOrder(null)}
              className="mt-4 h-10 w-full cursor-pointer rounded-xl bg-[#072c4d] text-xs font-extrabold text-white"
            >
              Selesai / Tutup
            </button>
          </div>
        </div>
      )}

      {/* Modal Lihat Bukti Pembayaran */}
      {viewProofUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Bukti Pembayaran Saya"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-5 text-center shadow-2xl">
            <h3 className="text-sm font-extrabold text-slate-900">
              Lampiran Bukti Pembayaran
            </h3>
            <img
              src={viewProofUrl}
              alt="Bukti bayar"
              className="mx-auto mt-3 max-h-80 w-auto rounded-2xl border border-slate-200 object-contain p-2"
            />
            <button
              type="button"
              onClick={() => setViewProofUrl(null)}
              className="mt-4 h-9 w-full cursor-pointer rounded-xl bg-[#072c4d] text-xs font-extrabold text-white"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Modal Pratinjau & Unduh PDF Invoice Resmi */}
      {invoiceOrder && (
        <InvoicePreviewModal
          order={invoiceOrder}
          onClose={() => setInvoiceOrder(null)}
        />
      )}

      {/* Modal Resmi Upload / Upload Ulang Bukti Pesanan Terkunci ke orderId */}
      {uploadProofOrder && (
        <OrderProofUploadModal
          key={uploadProofOrder.id}
          order={uploadProofOrder}
          onClose={() => setUploadProofOrder(null)}
          onSuccess={(msg) => {
            setUploadProofOrder(null);
            setProofBannerText(msg);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
