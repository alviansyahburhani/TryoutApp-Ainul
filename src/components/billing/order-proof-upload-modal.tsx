"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { submitParticipantOrderProofAction } from "@/app/actions/billing-user-actions";
import {
  createClientIdempotencyKey,
  formatPlanDurationLabel,
  formatRupiah,
  preventEnterSubmitOnInputs,
  type AdminOrderItem,
} from "@/components/billing/billing-types";
import {
  compressImageFileToWebp,
  uploadFileClient,
  validateClientImageFile,
} from "@/lib/client-upload";

export function OrderProofUploadModal({
  order,
  onClose,
  onSuccess,
}: {
  order: AdminOrderItem;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const isFreeClaim = order.totalAmount === 0;
  const isReplacingWaiting = order.status === "WAITING_VERIFICATION";
  const isResubmittingRejected = order.status === "REJECTED";

  const [proofUrl, setProofUrl] = useState("");
  const [localPreviewUrl, setLocalPreviewUrl] = useState("");
  const [proofInfo, setProofInfo] = useState("");
  const [note, setNote] = useState(order.userNote ?? "");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [idemKey, setIdemKey] = useState(() => createClientIdempotencyKey());

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const rawFile = e.target.files?.[0];
    e.target.value = "";
    if (!rawFile) return;

    setErrorMsg("");
    setProofUrl("");
    setProofInfo("");

    const validationErr = await validateClientImageFile(rawFile);
    if (validationErr) {
      setLocalPreviewUrl("");
      setErrorMsg(validationErr);
      return;
    }

    setLocalPreviewUrl(URL.createObjectURL(rawFile));
    setUploading(true);

    try {
      const compressed = await compressImageFileToWebp(rawFile, 1280, 0.74);
      const res = await uploadFileClient({ file: compressed, folder: "proofs" });
      if (!res.ok) {
        setLocalPreviewUrl("");
        setProofUrl("");
        setErrorMsg(res.error);
        return;
      }
      const sizeKb = Math.max(1, Math.round(compressed.size / 1024));
      setProofUrl(res.url);
      setProofInfo(`Gambar siap dikirim (${sizeKb} KB • Terkompresi cepat)`);
    } catch (err) {
      setLocalPreviewUrl("");
      setProofUrl("");
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Gagal memproses foto bukti. Silakan pilih ulang gambar.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg("");

    if (!proofUrl) {
      setErrorMsg(
        isFreeClaim
          ? "Pilih foto screenshot bukti persyaratan terlebih dahulu."
          : "Pilih foto struk / bukti pembayaran terlebih dahulu.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitParticipantOrderProofAction({
        orderId: order.id,
        proofUrl,
        userNote: note.trim(),
        idempotencyKey: idemKey,
      });

      if (res.ok) {
        onSuccess(
          res.message ||
            `Bukti untuk pesanan #${order.invoiceNo} berhasil dikirim!`,
        );
        return;
      }

      setIdemKey(createClientIdempotencyKey());
      setErrorMsg(
        res.error || "Gagal menyimpan bukti pesanan. Silakan coba lagi.",
      );
    } catch {
      setIdemKey(createClientIdempotencyKey());
      setErrorMsg(
        "Koneksi ke server terputus saat mengirim bukti. Periksa jaringan Anda lalu coba lagi.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const modalTitle = isReplacingWaiting
    ? isFreeClaim
      ? "Ganti Bukti Syarat Klaim Gratis"
      : "Ganti Bukti Pembayaran"
    : isResubmittingRejected
      ? isFreeClaim
        ? "Unggah Ulang Bukti Syarat"
        : "Unggah Ulang Bukti Pembayaran"
      : "Upload Bukti Pembayaran";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${modalTitle} #${order.invoiceNo}`}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-6 text-slate-900 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <span className="inline-block rounded-full bg-sky-100 px-2.5 py-0.5 font-mono text-[10px] font-extrabold text-[#072c4d]">
              #{order.invoiceNo}
            </span>
            <h2 className="mt-1.5 text-base font-extrabold text-slate-900 sm:text-lg">
              {modalTitle}
            </h2>
            <p className="mt-0.5 text-xs font-semibold text-slate-500">
              {order.planName} ({formatPlanDurationLabel(order.planDurationDays)})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Tutup modal upload bukti"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          onKeyDown={preventEnterSubmitOnInputs}
          className="mt-4 space-y-4 text-xs"
        >
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 font-bold text-red-800"
            >
              {errorMsg}
            </div>
          )}

          {isResubmittingRejected && order.rejectReason && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-red-900">
              <p className="font-extrabold">Alasan Penolakan Sebelumnya:</p>
              <p className="mt-0.5">{order.rejectReason}</p>
            </div>
          )}

          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <span className="font-bold text-slate-600">
              {isFreeClaim ? "Jenis Pengajuan" : "Nominal Tagihan"}
            </span>
            <span className="text-base font-black text-[#072c4d]">
              {isFreeClaim
                ? "Rp 0 (Klaim Gratis)"
                : formatRupiah(order.totalAmount)}
            </span>
          </div>

          <div>
            <label
              htmlFor={`order-proof-input-${order.id}`}
              className="mb-1.5 block font-extrabold text-slate-800"
            >
              {isFreeClaim
                ? "Pilih Foto Screenshot Bukti Syarat"
                : "Pilih Foto Struk / Bukti Transfer"}{" "}
              <span className="text-red-600">*</span>
            </label>
            <input
              id={`order-proof-input-${order.id}`}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={uploading || submitting}
              onChange={handleFileChange}
              className="block w-full cursor-pointer rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#072c4d] file:px-3.5 file:py-1.5 file:text-xs file:font-bold file:text-white hover:file:bg-[#04182b] disabled:opacity-50"
            />
            {proofInfo && (
              <p className="mt-1.5 text-[11px] font-bold text-[#072c4d]">
                {proofInfo}
              </p>
            )}

            {(localPreviewUrl || proofUrl) && (
              <div className="relative mt-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={localPreviewUrl || proofUrl}
                  alt="Pratinjau bukti pesanan"
                  onError={() => {
                    setLocalPreviewUrl("");
                    setProofUrl("");
                    setProofInfo("");
                    setErrorMsg(
                      "Gagal memuat pratinjau gambar. Silakan pilih ulang file foto Anda.",
                    );
                  }}
                  className={`max-h-48 w-full rounded-lg object-contain transition-opacity ${
                    uploading ? "opacity-70" : "opacity-100"
                  }`}
                />
                {uploading && (
                  <div className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/80 px-3 py-1 text-[10px] font-extrabold text-white shadow-sm">
                    <span className="h-2 w-2 animate-ping rounded-full bg-sky-300" />
                    <span>Menyiapkan gambar...</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor={`order-proof-note-${order.id}`}
              className="mb-1 block font-bold text-slate-700"
            >
              Catatan Tambahan (Opsional)
            </label>
            <input
              id={`order-proof-note-${order.id}`}
              type="text"
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                isFreeClaim
                  ? "Contoh: Username IG @namaanda"
                  : "Contoh: Transfer a.n. Budi Santoso"
              }
              className="h-10 w-full rounded-xl border border-slate-300 px-3.5 text-xs font-medium text-slate-900 focus:border-[#072c4d] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-10 cursor-pointer rounded-xl border border-slate-200 px-4 font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={uploading || !proofUrl || submitting}
              className="h-10 cursor-pointer rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-5 font-extrabold text-[#04182b] shadow-sm transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Menyimpan..." : "Kirim Bukti Pesanan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
