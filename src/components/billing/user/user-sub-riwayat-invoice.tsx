"use client";

import { useMemo, useState, type ChangeEvent } from "react";
import Link from "next/link";
import {
  formatBillingDateOnly,
  formatBillingDateTime,
  formatRupiah,
  getOrderStatusBadge,
  type AdminOrderItem,
} from "@/components/billing/billing-types";
import { InvoicePreviewModal } from "@/components/billing/invoice-preview-modal";

const ITEMS_PER_PAGE = 5;

export function UserSubRiwayatInvoice({
  orders,
  onReuploadProof,
  onCancelOrder,
}: {
  orders: AdminOrderItem[];
  onReuploadProof: (payload: {
    orderId: string;
    proofUrl: string;
    userNote: string;
  }) => Promise<boolean>;
  onCancelOrder: (orderId: string) => Promise<void>;
}) {
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "WAITING_VERIFICATION" | "PAID" | "REJECTED"
  >("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  const [invoiceOrder, setInvoiceOrder] = useState<AdminOrderItem | null>(null);
  const [viewProofOrder, setViewProofOrder] = useState<AdminOrderItem | null>(
    null,
  );

  // Modal Unggah Ulang Bukti (Jika ditolak / belum upload)
  const [reuploadTarget, setReuploadTarget] = useState<AdminOrderItem | null>(
    null,
  );
  const [newProofUrl, setNewProofUrl] = useState("");
  const [newNote, setNewNote] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== "ALL" && o.status !== statusFilter) return false;
      return true;
    });
  }, [orders, statusFilter]);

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

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError("");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "proofs");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || !data?.url) {
        setUploadError(data?.error || "Gagal mengunggah foto bukti baru.");
      } else {
        setNewProofUrl(String(data.url));
      }
    } catch {
      setUploadError("Terjadi kesalahan jaringan saat mengunggah bukti.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-5">
          <div>
            <h1 className="text-base font-extrabold text-slate-900 sm:text-lg">
              Riwayat Invoice &amp; Pesanan Saya
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Daftar seluruh pengajuan pembayaran dan dokumen Invoice resmi paket Pro milik akun Anda.
            </p>
          </div>

          <Link
            href="/dashboard/billing"
            className="inline-flex h-9 items-center rounded-xl bg-[#072c4d] px-4 text-xs font-extrabold text-white hover:bg-[#04182b]"
          >
            Lihat Pilihan Paket
          </Link>
        </div>

        {/* Filter Status */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: "ALL", label: "Semua Riwayat" },
              { key: "PAID", label: "Lunas (Invoice Aktif)" },
              { key: "WAITING_VERIFICATION", label: "Menunggu Verifikasi" },
              { key: "REJECTED", label: "Perlu Perbaikan / Ditolak" },
            ] as const
          ).map((pill) => (
            <button
              key={pill.key}
              type="button"
              onClick={() => {
                setStatusFilter(pill.key);
                setCurrentPage(1);
              }}
              className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                statusFilter === pill.key
                  ? "bg-[#072c4d] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {filteredOrders.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-slate-200 py-14 text-center">
            <p className="text-sm font-bold text-slate-700">
              Belum ada riwayat invoice atau pesanan pada kategori ini.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Setelah Anda memilih paket atau diaktifkan oleh Admin, invoice akan otomatis tersimpan di halaman ini.
            </p>
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[880px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-extrabold tracking-wider text-slate-600 uppercase">
                  <th className="rounded-tl-xl px-4 py-3.5">No. Invoice</th>
                  <th className="px-4 py-3.5">Tanggal</th>
                  <th className="px-4 py-3.5">Paket &amp; Masa Aktif</th>
                  <th className="px-4 py-3.5">Metode &amp; Nominal</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="rounded-tr-xl px-4 py-3.5 text-right">
                    Dokumen / Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedOrders.map((o) => {
                  const st = getOrderStatusBadge(o.status);
                  return (
                    <tr key={o.id} className="transition hover:bg-sky-50/40">
                      <td className="px-4 py-4 align-top font-mono font-extrabold text-[#072c4d]">
                        #{o.invoiceNo}
                      </td>

                      <td className="px-4 py-4 align-top">
                        <p className="font-bold text-slate-900">
                          {formatBillingDateTime(
                            o.verifiedAtIso || o.createdAtIso,
                          )}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {o.verifiedAtIso
                            ? "Tanggal Verifikasi"
                            : "Tanggal Pengajuan"}
                        </p>
                      </td>

                      <td className="px-4 py-4 align-top">
                        <p className="font-extrabold text-slate-900">
                          {o.planName} ({o.planDurationDays} Hari)
                        </p>
                        {o.subscriptionStartsAtIso &&
                          o.subscriptionEndsAtIso && (
                            <p className="mt-0.5 text-[11px] font-semibold text-[#0c4f82]">
                              Aktif:{" "}
                              {formatBillingDateOnly(o.subscriptionStartsAtIso)}{" "}
                              s/d{" "}
                              {formatBillingDateOnly(o.subscriptionEndsAtIso)}
                            </p>
                          )}
                        {o.userNote && (
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            Catatan: {o.userNote}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-4 align-top">
                        <p className="font-semibold text-slate-700">
                          {o.paymentMethodName || "Aktivasi Admin"}
                        </p>
                        <p className="mt-0.5 text-sm font-black text-[#072c4d]">
                          {formatRupiah(o.totalAmount)}
                        </p>
                      </td>

                      <td className="px-4 py-4 align-top">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${st.className}`}
                        >
                          {st.label}
                        </span>
                        {o.status === "REJECTED" && o.rejectReason && (
                          <p className="mt-1 max-w-[210px] text-[11px] font-semibold text-red-700">
                            Catatan Admin: {o.rejectReason}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-4 text-right align-top">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {o.status === "PAID" && (
                            <button
                              type="button"
                              onClick={() => setInvoiceOrder(o)}
                              className="h-8 cursor-pointer rounded-lg bg-[#072c4d] px-3 text-[11px] font-extrabold text-white shadow-2xs hover:bg-[#04182b]"
                            >
                              Download Invoice (PDF)
                            </button>
                          )}

                          {o.proofUrl && o.status !== "PAID" && (
                            <button
                              type="button"
                              onClick={() => setViewProofOrder(o)}
                              className="h-8 cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                            >
                              Lihat Bukti
                            </button>
                          )}

                          {(o.status === "REJECTED" ||
                            o.status === "PENDING") && (
                            <button
                              type="button"
                              onClick={() => {
                                setReuploadTarget(o);
                                setNewProofUrl("");
                                setNewNote(o.userNote ?? "");
                                setUploadError("");
                              }}
                              className="h-8 cursor-pointer rounded-lg bg-[#f04e18] px-3 text-[11px] font-extrabold text-white hover:bg-[#d94110]"
                            >
                              Kirim Ulang Bukti
                            </button>
                          )}

                          {(o.status === "WAITING_VERIFICATION" ||
                            o.status === "PENDING") && (
                            <button
                              type="button"
                              onClick={() => onCancelOrder(o.id)}
                              className="h-8 cursor-pointer rounded-lg border border-red-200 bg-red-50 px-2.5 text-[11px] font-bold text-red-700 hover:bg-red-100"
                            >
                              Batalkan
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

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
                invoice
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
                      className={`h-9 min-w-[36px] cursor-pointer rounded-xl px-2.5 text-xs font-extrabold ${
                        pageNum === safePage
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
          </div>
        )}
      </section>

      {/* Modal Pratinjau Bukti Bayar yang Dikirim Peserta */}
      {viewProofOrder && viewProofOrder.proofUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Bukti Pembayaran Saya"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-5 text-center shadow-2xl">
            <h3 className="text-sm font-extrabold text-slate-900">
              Bukti Bayar #{viewProofOrder.invoiceNo}
            </h3>
            <img
              src={viewProofOrder.proofUrl}
              alt="Bukti bayar"
              className="mx-auto mt-3 max-h-80 w-auto rounded-2xl border border-slate-200 object-contain p-2"
            />
            <button
              type="button"
              onClick={() => setViewProofOrder(null)}
              className="mt-4 h-9 w-full cursor-pointer rounded-xl bg-[#072c4d] text-xs font-extrabold text-white"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Modal Kirim Ulang Bukti Bayar */}
      {reuploadTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Kirim Ulang Bukti Pembayaran"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <h3 className="text-base font-extrabold text-slate-900">
              Kirim Ulang Bukti — #{reuploadTarget.invoiceNo}
            </h3>
            {reuploadTarget.rejectReason && (
              <p className="mt-1 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
                Alasan sebelumnya: {reuploadTarget.rejectReason}
              </p>
            )}

            <div className="mt-4 space-y-3 text-xs">
              {uploadError && (
                <p className="font-bold text-red-600">{uploadError}</p>
              )}

              <label className="inline-flex h-10 cursor-pointer items-center rounded-xl bg-[#072c4d] px-4 font-extrabold text-white">
                <span>
                  {uploading
                    ? "Mengunggah..."
                    : newProofUrl
                      ? "Ganti Foto Baru"
                      : "Pilih Foto Struk Baru"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>

              {newProofUrl && (
                <img
                  src={newProofUrl}
                  alt="Preview bukti baru"
                  className="max-h-40 w-auto rounded-xl border border-slate-200 object-contain p-1"
                />
              )}

              <div>
                <label
                  htmlFor="reupload-note"
                  className="block font-bold text-slate-700"
                >
                  Catatan Tambahan (Opsional)
                </label>
                <input
                  id="reupload-note"
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-slate-300 px-3 font-medium text-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReuploadTarget(null)}
                  className="h-10 cursor-pointer rounded-xl border border-slate-200 px-4 font-bold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={!newProofUrl || uploading}
                  onClick={async () => {
                    const targetId = reuploadTarget.id;
                    const ok = await onReuploadProof({
                      orderId: targetId,
                      proofUrl: newProofUrl,
                      userNote: newNote,
                    });
                    if (ok) setReuploadTarget(null);
                  }}
                  className="h-10 cursor-pointer rounded-xl bg-[#f04e18] px-5 font-extrabold text-white disabled:opacity-50"
                >
                  Kirim Bukti Baru
                </button>
              </div>
            </div>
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
    </div>
  );
}
