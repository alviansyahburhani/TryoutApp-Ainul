"use client";

import { useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ConfirmActionModal } from "@/components/confirm-action-modal";
import { uploadFileClient } from "@/lib/client-upload";
import {
  resetLandingGalleryAction,
  saveLandingGalleryAction,
  type LandingGalleryConfigData,
  type LandingGalleryPhoto,
} from "@/app/actions/landing-actions";
import { GalleryInteractiveShowcase } from "@/components/landing/landing-gallery-section";

export function AdminGalleryClient({
  initialConfig,
}: {
  initialConfig: LandingGalleryConfigData;
}) {
  const router = useRouter();
  const [heading, setHeading] = useState(initialConfig.heading);
  const [description, setDescription] = useState(initialConfig.description);
  const [photos, setPhotos] = useState<LandingGalleryPhoto[]>(
    initialConfig.photos,
  );
  const [isCustom, setIsCustom] = useState(initialConfig.isCustom);
  const [manualUrl, setManualUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleUploadFiles(e: ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    e.target.value = "";

    const remainingSlots = 24 - photos.length;
    if (remainingSlots <= 0) {
      setFeedback({
        type: "error",
        text: "Batas maksimal 24 foto telah tercapai. Hapus salah satu foto terlebih dahulu.",
      });
      return;
    }

    const filesToUpload = files.slice(0, remainingSlots);
    setFeedback(null);
    setUploading(true);

    const uploadedItems: LandingGalleryPhoto[] = [];
    let failCount = 0;

    try {
      let lastError = "";
      for (let i = 0; i < filesToUpload.length; i++) {
        const file = filesToUpload[i];
        if (!file.type.startsWith("image/")) {
          failCount++;
          continue;
        }

        const res = await uploadFileClient({ file, folder: "banners" });
        if (!res.ok) {
          failCount++;
          lastError = res.error;
          continue;
        }

        uploadedItems.push({
          id: `gallery-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          imageUrl: res.url,
        });
      }

      if (uploadedItems.length > 0) {
        setPhotos((prev) => [...prev, ...uploadedItems]);
        setFeedback({
          type: "success",
          text:
            failCount > 0
              ? `${uploadedItems.length} foto berhasil diunggah (${failCount} gagal: ${lastError || "melebihi 4 MB / format tidak valid"}). Klik Simpan Perubahan untuk menerbitkan.`
              : `${uploadedItems.length} foto berhasil ditambahkan. Klik Simpan Perubahan untuk menerbitkan ke halaman depan.`,
        });
      } else {
        setFeedback({
          type: "error",
          text:
            lastError ||
            "Gagal mengunggah foto. Pastikan format JPG, PNG, atau WEBP (maksimal 4 MB).",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kendala jaringan saat mengunggah foto.",
      });
    } finally {
      setUploading(false);
    }
  }

  function handleAddManualUrl() {
    const trimmed = manualUrl.trim();
    if (!trimmed) return;

    if (
      !trimmed.startsWith("/") &&
      !trimmed.startsWith("https://") &&
      !trimmed.startsWith("http://")
    ) {
      setFeedback({
        type: "error",
        text: "URL gambar harus diawali https:// atau path lokal /.",
      });
      return;
    }

    if (photos.length >= 24) {
      setFeedback({
        type: "error",
        text: "Maksimal 24 foto pada Galeri.",
      });
      return;
    }

    setPhotos((prev) => [
      ...prev,
      {
        id: `gallery-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        imageUrl: trimmed,
      },
    ]);
    setManualUrl("");
    setFeedback({
      type: "success",
      text: "Foto dari tautan URL ditambahkan. Jangan lupa klik Simpan Perubahan.",
    });
  }

  function handleMovePhoto(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= photos.length) return;
    setPhotos((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next;
    });
  }

  function handleRemovePhoto(idx: number) {
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSave() {
    setFeedback(null);
    setSaving(true);
    try {
      const res = await saveLandingGalleryAction({
        heading,
        description,
        photos,
      });

      if (!res.ok) {
        setFeedback({ type: "error", text: res.error });
        return;
      }

      setHeading(res.data.heading);
      setDescription(res.data.description);
      setPhotos(res.data.photos);
      setIsCustom(res.data.isCustom);
      setFeedback({ type: "success", text: res.message });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    setConfirmResetOpen(true);
  }

  async function executeResetGallery() {
    setConfirmResetOpen(false);
    setFeedback(null);
    setSaving(true);
    try {
      const res = await resetLandingGalleryAction();
      if (!res.ok) {
        setFeedback({ type: "error", text: res.error });
        return;
      }

      setHeading(res.data.heading);
      setDescription(res.data.description);
      setPhotos(res.data.photos);
      setIsCustom(res.data.isCustom);
      setFeedback({ type: "success", text: res.message });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Header Studio Admin Galeri */}
      <div className="relative overflow-hidden rounded-2xl border border-[#0c4f82]/20 bg-[linear-gradient(135deg,#04182b_0%,#072c4d_55%,#0c4f82_100%)] p-6 text-white shadow-sm sm:p-7">
        <div
          className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-[#38bdf8]/15 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-sky-200">
              Kelola Landing / Galeri
            </div>
            <h1 className="mt-2.5 text-xl font-extrabold tracking-tight sm:text-2xl">
              Galeri ABDI Institute
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-200/85">
              Unggah foto-foto aktivitas belajar offline, simulasi tatap muka,
              dan kegiatan peserta. Kartu tampil bersih tanpa teks tambahan di
              bawah Paket Belajar pada halaman depan.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <Link
              href="/#galeri"
              target="_blank"
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <span>Lihat di Landing Page</span>
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 14 14 6" />
                <path d="M7 6h7v7" />
              </svg>
            </Link>
          </div>
        </div>
      </div>

      {/* Notifikasi Status */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-bold opacity-70 hover:opacity-100"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Pratinjau Interaktif Langsung */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#edf3f9] p-5 shadow-xs sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/90 pb-3.5">
          <div>
            <h2 className="text-sm font-bold text-[#072c4d]">
              Pratinjau Langsung Section Galeri
            </h2>
            <p className="text-xs text-slate-500">
              {photos.length > 0
                ? `Menampilkan ${photos.length} kartu foto dokumentasi`
                : "Belum ada galeri yang dimiliki — menampilkan kotak status kosong"}
            </p>
          </div>
          <span className="rounded-full bg-[#072c4d]/10 px-3 py-1 text-[11px] font-semibold text-[#072c4d]">
            {isCustom ? "Tersimpan Kustom" : "Default"}
          </span>
        </div>

        <GalleryInteractiveShowcase
          heading={heading || "Galeri ABDI Institute"}
          description={
            description ||
            "Dokumentasi aktivitas belajar tatap muka dan simulasi intensif peserta."
          }
          photos={photos}
          compact
        />
      </div>

      {/* Form Editor Teks & Manajemen Foto */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Pengaturan Teks Kiri */}
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 xl:col-span-5">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Teks Pengantar Galeri
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Ditampilkan pada kolom sebelah kiri sejajar dengan slider foto.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Judul Section
              </label>
              <input
                type="text"
                maxLength={90}
                value={heading}
                onChange={(e) => setHeading(e.target.value)}
                placeholder="Galeri ABDI Institute"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-[#0c4f82] focus:bg-white focus:ring-2 focus:ring-[#0c4f82]/15"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Deskripsi Singkat
              </label>
              <textarea
                rows={4}
                maxLength={320}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan secara ringkas suasana kegiatan belajar offline..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-[#0c4f82] focus:bg-white focus:ring-2 focus:ring-[#0c4f82]/15"
              />
              <p className="mt-1 text-right text-[11px] text-slate-400">
                {description.length}/320 karakter
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={saving || uploading}
              onClick={handleReset}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Reset Default
            </button>

            <button
              type="button"
              disabled={saving || uploading}
              onClick={handleSave}
              className="inline-flex items-center gap-2 rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-5 py-2.5 text-xs font-extrabold text-[#04182b] shadow-sm transition hover:brightness-105 disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </div>

        {/* Daftar & Upload Foto Kanan */}
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Daftar Foto Kegiatan ({photos.length}/24)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Bisa pilih banyak foto sekaligus. Hanya gambar murni yang tampil
                di kartu tanpa teks tambahan.
              </p>
            </div>

            <label
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#072c4d] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#0c4f82] ${
                uploading || photos.length >= 24
                  ? "pointer-events-none opacity-50"
                  : ""
              }`}
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M10 13V4" />
                <path d="m6.5 7.5 3.5-3.5 3.5 3.5" />
                <path d="M4 14.5v1a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5v-1" />
              </svg>
              <span>{uploading ? "Mengunggah..." : "Tambah Foto"}</span>
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={uploading || photos.length >= 24}
                onChange={handleUploadFiles}
                className="hidden"
              />
            </label>
          </div>

          {/* Opsi Tambah Lewat URL */}
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddManualUrl();
                }
              }}
              placeholder="Atau tempel tautan URL gambar (https://...) lalu klik Tambah URL"
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs text-slate-800 outline-none transition focus:border-[#0c4f82] focus:bg-white"
            />
            <button
              type="button"
              onClick={handleAddManualUrl}
              disabled={!manualUrl.trim() || photos.length >= 24}
              className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-45"
            >
              Tambah URL
            </button>
          </div>

          {/* Grid Kartu Foto yang Diunggah */}
          {photos.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#072c4d]/10 text-[#072c4d]">
                <svg
                  className="h-6 w-6"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="3" width="18" height="18" rx="3" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <path d="m21 15-5-5L5 21" />
                </svg>
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-800">
                Belum ada foto dokumentasi
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Klik tombol <strong>Tambah Foto</strong> di kanan atas untuk
                mengunggah foto kegiatan belajar offline ABDI Institute.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
              {photos.map((photo, index) => (
                <div
                  key={photo.id}
                  className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-2xs"
                >
                  <div className="aspect-[4/4.3] w-full overflow-hidden bg-[#072c4d]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.imageUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </div>

                  {/* Bar Kontrol Urutan & Hapus */}
                  <div className="flex items-center justify-between border-t border-slate-200/80 bg-white px-2.5 py-2">
                    <span className="text-[11px] font-bold text-slate-600">
                      #{index + 1}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => handleMovePhoto(index, -1)}
                        title="Geser ke kiri"
                        aria-label="Geser foto ke kiri"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 disabled:opacity-35"
                      >
                        <svg
                          className="h-3.5 w-3.5"
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="m12 5-5 5 5 5" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        disabled={index === photos.length - 1}
                        onClick={() => handleMovePhoto(index, 1)}
                        title="Geser ke kanan"
                        aria-label="Geser foto ke kanan"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 disabled:opacity-35"
                      >
                        <svg
                          className="h-3.5 w-3.5"
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="m8 5 5 5-5 5" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(index)}
                        title="Hapus foto"
                        aria-label="Hapus foto"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 transition hover:bg-rose-100"
                      >
                        <svg
                          className="h-3.5 w-3.5"
                          viewBox="0 0 20 20"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M5.5 6.5h9" />
                          <path d="M8 6.5V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5" />
                          <path d="m6.5 6.5.6 8.5a1 1 0 0 0 1 .9h3.8a1 1 0 0 0 1-.9l.6-8.5" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmActionModal
        open={confirmResetOpen}
        title="Reset Galeri ke Pengaturan Awal?"
        description="Seluruh daftar foto kustom pada Galeri ABDI Institute akan dikosongkan dan dikembalikan ke pengaturan bawaan."
        confirmLabel="Ya, Reset Galeri"
        disabled={saving}
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          void executeResetGallery();
        }}
      />
    </div>
  );
}
