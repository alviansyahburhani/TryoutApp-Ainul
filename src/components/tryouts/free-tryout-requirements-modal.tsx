"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { claimFreeConditionalPlanAction } from "@/app/actions/billing-user-actions";
import { BrandLoadingOverlay } from "@/components/brand-loading-overlay";
import {
  createClientIdempotencyKey,
  formatPlanDurationLabel,
} from "@/components/billing/billing-types";
import {
  compressImageFileToWebp,
  uploadFileClient,
  validateClientImageFile,
} from "@/lib/client-upload";

export type FreeTryoutClaimInfo = {
  planId: string;
  planName: string;
  durationDays: number;
  requirementsText: string;
  tryoutTitles: string[];
  isWaitingVerification: boolean;
  lastRejectedReason?: string | null;
};

export function FreeTryoutRequirementsModal({
  tryoutTitle,
  claimInfo,
  isAdminPreview = false,
  onClose,
}: {
  tryoutTitle: string;
  claimInfo: FreeTryoutClaimInfo;
  isAdminPreview?: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [proofUrl, setProofUrl] = useState("");
  const [localPreviewUrl, setLocalPreviewUrl] = useState("");
  const [proofInfo, setProofInfo] = useState("");
  const [note, setNote] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [submittedSuccessMsg, setSubmittedSuccessMsg] = useState("");
  const [idemKey, setIdemKey] = useState(() => createClientIdempotencyKey());

  // Bersihkan blob URL lokal dari memori browser saat modal ditutup / gambar diganti
  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  const isWaiting =
    claimInfo.isWaitingVerification || Boolean(submittedSuccessMsg);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const rawFile = e.target.files?.[0];
    e.target.value = "";
    if (!rawFile) return;

    // Kosongkan bukti sebelumnya supaya bila unggahan baru ini gagal, tombol submit langsung terkunci kembali
    setErrorMsg("");
    setProofUrl("");
    setProofInfo("");

    const validationErr = await validateClientImageFile(rawFile);
    if (validationErr) {
      setLocalPreviewUrl("");
      setErrorMsg(validationErr);
      return;
    }

    // 1. Tampilkan preview INSTAN (0 ms) dari memori lokal seperti WhatsApp!
    const instantBlobUrl = URL.createObjectURL(rawFile);
    setLocalPreviewUrl(instantBlobUrl);
    setUploading(true);

    try {
      // 2. Kompresi cepat hardware (~20 ms, ~70-120 KB) lalu unggah di latar belakang
      const compressed = await compressImageFileToWebp(rawFile, 1280, 0.74);
      const uploaded = await uploadFileClient({
        file: compressed,
        folder: "proofs",
      });
      if (!uploaded.ok) {
        setLocalPreviewUrl("");
        setProofUrl("");
        setErrorMsg(uploaded.error);
        return;
      }
      const sizeKb = Math.max(1, Math.round(compressed.size / 1024));
      setProofUrl(uploaded.url);
      setProofInfo(`Bukti siap dikirim (${sizeKb} KB • Terkompresi cepat)`);
    } catch (err) {
      setLocalPreviewUrl("");
      setProofUrl("");
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Gagal mengunggah foto bukti persyaratan. Silakan coba lagi.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isAdminPreview) return;

    setErrorMsg("");
    if (!proofUrl) {
      setErrorMsg(
        "Unggah foto screenshot bukti pemenuhan persyaratan terlebih dahulu.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await claimFreeConditionalPlanAction({
        planId: claimInfo.planId,
        proofUrl,
        userNote: note.trim(),
        idempotencyKey: idemKey,
      });

      if (res.ok) {
        setSubmittedSuccessMsg(
          res.message ||
          "Bukti persyaratan berhasil dikirim! Silakan tunggu Admin memeriksa dan menekan Accept.",
        );
        router.refresh();
        return;
      }

      setIdemKey(createClientIdempotencyKey());
      setErrorMsg(
        res.error || "Gagal mengirim klaim akses gratis. Silakan coba lagi.",
      );
    } catch {
      setIdemKey(createClientIdempotencyKey());
      setErrorMsg(
        "Koneksi ke server terputus saat mengirim bukti klaim. Periksa jaringan Anda lalu coba kirim ulang.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function preventEnterOnTextInput(e: React.KeyboardEvent<HTMLFormElement>) {
    if (e.key !== "Enter") return;
    const target = e.target as HTMLElement | null;
    if (target?.tagName.toLowerCase() === "input") {
      e.preventDefault();
    }
  }

  return (
    <>
      {submitting && <BrandLoadingOverlay />}

      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Persyaratan akses gratis ${tryoutTitle}`}
        className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      >
        <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white text-slate-900 shadow-2xl">
          {/* Header Silver Slate / Titanium + Badge Perak FREE ACCESS */}
          <div className="relative overflow-hidden bg-[linear-gradient(155deg,#1E293B_0%,#334155_54%,#475569_100%)] p-6 text-white sm:p-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-14 -right-10 h-44 w-44 rounded-full bg-slate-300/15 blur-3xl"
            />

            <div className="relative z-10 flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(135deg,#F8FAFC_0%,#E2E8F0_55%,#CBD5E1_100%)] px-3 py-1 text-[10px] font-black tracking-wider text-[#0F172A] uppercase shadow-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0F172A]" />
                  FREE ACCESS • WAJIB VERIFIKASI SYARAT ADMIN
                </span>
                <h2 className="mt-2.5 text-lg leading-snug font-extrabold text-white sm:text-xl">
                  {tryoutTitle}
                </h2>
                <p className="mt-1 text-xs font-medium text-slate-200/95">
                  Program: <strong>{claimInfo.planName}</strong> • Masa Aktif{" "}
                  <strong>
                    {formatPlanDurationLabel(claimInfo.durationDays)}
                  </strong>{" "}
                  setelah di-Accept Admin
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup panel persyaratan"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/15 text-sm font-bold text-white transition hover:bg-white/25"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Body Panel Persyaratan */}
          <div className="space-y-4 p-6 text-xs sm:p-7">
            {isAdminPreview && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-[11px] font-semibold text-[#072c4d]">
                <span>
                  <strong>Mode Pratinjau Admin:</strong> Peserta Free tidak
                  dapat membuka soal tryout ini sebelum syaratnya Anda periksa
                  &amp; <strong>Accept</strong>.
                </span>
                <Link
                  href="/dashboard/billing/paket"
                  className="font-extrabold text-[#0c4f82] underline"
                >
                  Edit Syarat di Kelola Paket
                </Link>
              </div>
            )}

            {/* Info Penolakan Sebelumnya jika Admin Menolak Bukti Peserta */}
            {!isAdminPreview && !isWaiting && claimInfo.lastRejectedReason && (
              <div className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-xs leading-relaxed text-red-900">
                <p className="font-extrabold text-red-800">
                  ❌ Pengajuan Bukti Sebelumnya Belum Disetujui Admin:
                </p>
                <p className="mt-1 font-semibold">
                  &ldquo;{claimInfo.lastRejectedReason}&rdquo;
                </p>
                <p className="mt-1 text-[11px] text-red-800/90">
                  Silakan penuhi seluruh persyaratan dengan benar lalu unggah
                  ulang bukti terbaru di bawah ini.
                </p>
              </div>
            )}

            {/* Kotak Persyaratan Resmi dari Admin */}
            <div className="rounded-2xl border-2 border-slate-300 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold tracking-wide text-slate-900 uppercase">
                  Persyaratan Wajib Sebelum Akses Dibuka:
                </p>
                <span className="rounded-md bg-[#1E293B] px-2 py-0.5 text-[10px] font-extrabold text-white">
                  Wajib ACC Admin
                </span>
              </div>
              <p className="mt-2.5 whitespace-pre-line text-xs leading-relaxed font-semibold text-slate-700">
                {claimInfo.requirementsText?.trim() ||
                  "Penuhi persyaratan resmi yang ditetapkan Admin lalu unggah screenshot buktinya di bawah ini. Admin akan memeriksa bukti Anda terlebih dahulu sebelum membuka akses tryout gratis."}
              </p>
            </div>

            {/* Daftar Tryout yang Akan Terbuka dalam Paket Ini */}
            {claimInfo.tryoutTitles.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
                <p className="text-[11px] font-extrabold text-slate-800">
                  Paket Tryout yang Terbuka Penuh Setelah Di-Accept Admin:
                </p>
                <ul className="mt-1.5 space-y-1 text-[11px] font-bold text-slate-700">
                  {claimInfo.tryoutTitles.map((title, idx) => (
                    <li key={idx} className="flex items-center gap-1.5">
                      <span className="text-slate-700">✓</span>
                      <span>{title}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Kondisi 1: Sedang Menunggu Verifikasi & Accept Admin */}
            {!isAdminPreview && isWaiting ? (
              <div className="space-y-3 rounded-2xl border-2 border-amber-300 bg-amber-50/90 p-4">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 text-base" aria-hidden="true">
                  </span>
                  <div>
                    <p className="text-xs font-extrabold text-amber-950">
                      Menunggu Pemeriksaan &amp; Accept dari Admin
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed font-medium text-amber-950/90">
                      {submittedSuccessMsg ||
                        "Bukti persyaratan Anda sudah terkirim. Anda belum dapat mengakses tryout ini sebelum Admin memeriksa kesesuaian bukti syarat dan menekan tombol Accept."}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link
                    href="/dashboard/chat"
                    className="inline-flex h-9 items-center justify-center rounded-xl bg-[#072c4d] px-4 text-xs font-extrabold text-white transition hover:bg-[#04182b]"
                  >
                    Buka Ruang Chat Admin
                  </Link>
                  <Link
                    href="/dashboard/billing/invoice"
                    className="inline-flex h-9 items-center justify-center rounded-xl border border-amber-400 bg-white px-3.5 text-xs font-bold text-amber-950 transition hover:bg-amber-100/60"
                  >
                    Cek Status Verifikasi
                  </Link>
                </div>
              </div>
            ) : !isAdminPreview ? (
              /* Kondisi 2: Form Upload Bukti Screenshot Persyaratan (Khusus Peserta) */
              <form
                onSubmit={handleSubmit}
                onKeyDown={preventEnterOnTextInput}
                className="space-y-3.5"
              >
                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 font-bold text-red-800"
                  >
                    {errorMsg}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="tryout-popup-claim-proof"
                    className="mb-1.5 block font-extrabold text-slate-800"
                  >
                    Unggah Screenshot Bukti Persyaratan{" "}
                    <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="tryout-popup-claim-proof"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploading}
                    onChange={handleFileChange}
                    className="block w-full cursor-pointer rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#1E293B] file:px-3.5 file:py-1.5 file:text-xs file:font-bold file:text-white hover:file:bg-[#0F172A] disabled:cursor-not-allowed disabled:opacity-60"
                  />
                  {proofInfo && (
                    <p className="mt-1.5 text-[11px] font-bold text-[#072c4d]">
                      {proofInfo}
                    </p>
                  )}
                  {(localPreviewUrl || proofUrl) && (
                    <div className="relative mt-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                      <img
                        src={localPreviewUrl || proofUrl}
                        alt="Pratinjau bukti persyaratan"
                        onError={() => {
                          setLocalPreviewUrl("");
                          setProofUrl("");
                          setProofInfo("");
                          setErrorMsg(
                            "Gagal memuat pratinjau gambar bukti. Silakan pilih ulang screenshot Anda.",
                          );
                        }}
                        className={`max-h-44 w-full rounded-lg object-contain transition-opacity ${uploading ? "opacity-75" : "opacity-100"
                          }`}
                      />
                      {uploading && (
                        <div className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/80 px-3 py-1 text-[10px] font-extrabold text-white shadow-sm backdrop-blur-xs">
                          <span className="h-2 w-2 animate-ping rounded-full bg-sky-300" />
                          <span>Menyiapkan gambar...</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="tryout-popup-claim-note"
                    className="mb-1 block font-bold text-slate-700"
                  >
                    Catatan Tambahan (Opsional)
                  </label>
                  <input
                    id="tryout-popup-claim-note"
                    type="text"
                    maxLength={200}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Contoh: Username IG @namaanda / sudah share ke grup"
                    className="h-10 w-full rounded-xl border border-slate-300 px-3.5 text-xs font-medium text-slate-900 focus:border-[#072c4d] focus:outline-none"
                  />
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600">
                  <strong>Catatan Penting:</strong> Akses penuh tryout gratis
                  ini tidak langsung terbuka saat unggah foto, melainkan{" "}
                  <strong>
                    wajib diperiksa &amp; di-Accept oleh Admin terlebih dahulu
                  </strong>
                  .
                </div>

                <button
                  type="submit"
                  disabled={uploading || !proofUrl || submitting}
                  className="flex h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-[#1E293B] px-5 text-xs font-extrabold text-white shadow-md transition hover:bg-[#0F172A] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Kirim Bukti Persyaratan ke Admin
                </button>
              </form>
            ) : null}

            {/* Footer: Kembali & Opsi Upgrade Pro Tanpa Syarat */}
            <div className="flex flex-col-reverse items-center justify-between gap-2.5 border-t border-slate-100 pt-4 sm:flex-row">
              <button
                type="button"
                onClick={onClose}
                className="flex h-10 w-full cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
              >
                Kembali
              </button>

              {!isAdminPreview && (
                <p className="text-center text-[11px] font-medium text-slate-500 sm:text-right">
                  Ingin langsung buka semua Tryout &amp; Modul PDF tanpa
                  syarat?{" "}
                  <Link
                    href="/dashboard/billing"
                    className="font-extrabold text-[#9A701C] underline hover:text-[#7A5410]"
                  >
                    Upgrade Paket Pro
                  </Link>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
