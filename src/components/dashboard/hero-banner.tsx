"use client";

import { useActionState, useEffect, useState, type ChangeEvent } from "react";
import Link from "next/link";
import {
  createBannerAction,
  deleteBannerAction,
  type BannerActionState,
} from "@/app/actions/banner-actions";

export type BannerSlideItem = {
  id: string;
  heading: string;
  description: string;
  buttonText: string;
  buttonLink: string;
  imageUrl: string;
};

const initialActionState: BannerActionState = {};

export function DashboardHeroBanner({
  slides,
  isAdmin,
}: {
  slides: BannerSlideItem[];
  isAdmin: boolean;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [imagePreview, setImagePreview] = useState("");
  const [state, formAction, isPending] = useActionState(
    createBannerAction,
    initialActionState,
  );

  const safeSlides = slides.length > 0 ? slides : [];
  const currentIndex = activeIndex >= safeSlides.length ? 0 : activeIndex;
  const current = safeSlides[currentIndex];

  // Otomatis berganti slide setiap 5 detik jika ada 2 atau lebih banner yang di-up Admin
  useEffect(() => {
    if (safeSlides.length <= 1 || isPaused || manageOpen) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % safeSlides.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [safeSlides.length, isPaused, manageOpen]);

  // Konversi gambar yang dipilih Admin menjadi Data URL terkompresi agar langsung tersimpan tanpa setup bucket eksternal
  function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImagePreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  if (!current) return null;

  return (
    <section
      aria-label="Informasi dan pengumuman utama"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative min-h-[220px] overflow-hidden rounded-3xl bg-[#072c4d] text-white shadow-lg sm:min-h-[245px]"
    >
      {/* Cahaya halus di kiri atas agar tetap berdimensi tanpa membuat garis */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#0c4f82]/60 blur-3xl"
      />

      {/* ================= GAMBAR KANAN (Menyatu 100% Mulus dengan CSS Alpha Mask) ================= */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-full sm:w-[68%]"
      >
        <img
          key={current.id}
          src={current.imageUrl}
          alt=""
          style={{
            WebkitMaskImage:
              "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.15) 22%, rgba(0,0,0,0.75) 55%, black 85%)",
            maskImage:
              "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.15) 22%, rgba(0,0,0,0.75) 55%, black 85%)",
          }}
          className="h-full w-full object-cover object-center opacity-50 transition-opacity duration-500 sm:opacity-85"
        />
      </div>

      {/* ================= KONTEN TEKS KIRI (Heading + Teks Normal + Tombol Kapsul Putih) ================= */}
      <div className="relative z-10 flex h-full flex-col justify-between p-6 sm:p-8">
        {/* Tombol Kelola Banner (Hanya muncul untuk ADMIN) */}
        {isAdmin && (
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-sky-100 backdrop-blur-xs">
              Slide {currentIndex + 1} dari {safeSlides.length}
            </span>
            <button
              type="button"
              onClick={() => setManageOpen(true)}
              className="cursor-pointer rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white hover:text-[#072c4d]"
            >
              + Kelola Banner ({safeSlides.length})
            </button>
          </div>
        )}

        <div className="max-w-md space-y-2">
          {/* Heading (Dapat diatur Admin) */}
          <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-white drop-shadow-xs sm:text-3xl">
            {current.heading}
          </h1>

          {/* Teks Normal (Dapat diatur Admin) */}
          <p className="text-xs leading-relaxed font-medium text-sky-100/95 sm:text-sm">
            {current.description}
          </p>

          {/* Tombol Kapsul Putih (Persis "Continue Learning" di Gambar Referensi) */}
          <div className="pt-3">
            <Link
              href={current.buttonLink || "/dashboard/modules"}
              className="inline-flex h-11 items-center justify-center rounded-full bg-white px-6 text-xs font-extrabold text-[#072c4d] shadow-md transition hover:bg-sky-50"
            >
              {current.buttonText || "Continue Learning"}
            </Link>
          </div>
        </div>

        {/* Indikator Slide (Muncul otomatis jika ada 2 atau lebih banner) */}
        {safeSlides.length > 1 && (
          <div
            role="tablist"
            aria-label="Pilih slide banner"
            className="mt-5 flex items-center gap-2"
          >
            {safeSlides.map((slide, idx) => {
              const active = idx === currentIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Tampilkan banner ${idx + 1}: ${slide.heading}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-2 cursor-pointer rounded-full transition-all ${
                    active
                      ? "w-7 bg-white"
                      : "w-2 bg-white/40 hover:bg-white/70"
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* ================= MODAL ADMIN: TAMBAH & HAPUS SLIDE BANNER ================= */}
      {isAdmin && manageOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Kelola Banner Dashboard"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 text-slate-900 shadow-2xl sm:p-7">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Kelola Slide Banner Dashboard
                </h2>
                <p className="text-xs text-slate-600">
                  Jika ada 2 atau lebih banner, gambar &amp; teks akan otomatis berganti setiap 5 detik.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManageOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            {/* Daftar Slide Aktif Saat Ini */}
            <div className="mt-4 space-y-2.5">
              <p className="text-xs font-bold text-slate-700">
                Daftar Slide Saat Ini ({safeSlides.length})
              </p>
              {safeSlides.map((s, idx) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={s.imageUrl}
                      alt=""
                      className="h-11 w-16 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">
                        {idx + 1}. {s.heading}
                      </p>
                      <p className="truncate text-[11px] text-slate-600">
                        {s.description}
                      </p>
                    </div>
                  </div>
                  {!s.id.startsWith("default-") && (
                    <button
                      type="button"
                      onClick={() => deleteBannerAction(s.id)}
                      className="shrink-0 cursor-pointer rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 hover:bg-red-100"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Form Tambah Slide Baru */}
            <form action={formAction} noValidate className="mt-6 space-y-3.5 border-t border-slate-200 pt-5">
              <p className="text-xs font-extrabold text-[#072c4d] uppercase">
                + Tambah Slide Banner Baru
              </p>

              {state.error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800"
                >
                  {state.error}
                </div>
              )}

              {state.success && (
                <div
                  role="status"
                  className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900"
                >
                  {state.success}
                </div>
              )}

              {/* Heading */}
              <div>
                <label
                  htmlFor="banner-heading"
                  className="mb-1 block text-xs font-bold text-slate-800"
                >
                  Teks Heading (Judul Besar) <span className="text-red-600">*</span>
                </label>
                <input
                  id="banner-heading"
                  type="text"
                  name="heading"
                  required
                  placeholder="Contoh: Batch Baru Bimbingan SKD Kedinasan Dibuka!"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                />
                {state.fieldErrors?.heading && (
                  <p className="mt-1 text-xs font-semibold text-red-700">
                    {state.fieldErrors.heading}
                  </p>
                )}
              </div>

              {/* Teks Normal */}
              <div>
                <label
                  htmlFor="banner-description"
                  className="mb-1 block text-xs font-bold text-slate-800"
                >
                  Teks Normal (Keterangan di Bawah Heading){" "}
                  <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="banner-description"
                  name="description"
                  rows={2}
                  required
                  placeholder="Contoh: Ikuti simulasi CAT terstruktur dan sesi mentoring eksklusif bersama alumni kedinasan."
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 p-3 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                />
                {state.fieldErrors?.description && (
                  <p className="mt-1 text-xs font-semibold text-red-700">
                    {state.fieldErrors.description}
                  </p>
                )}
              </div>

              {/* Teks Tombol & Link */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="banner-btn-text"
                    className="mb-1 block text-xs font-bold text-slate-800"
                  >
                    Teks Tombol
                  </label>
                  <input
                    id="banner-btn-text"
                    type="text"
                    name="buttonText"
                    defaultValue="Continue Learning"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="banner-btn-link"
                    className="mb-1 block text-xs font-bold text-slate-800"
                  >
                    Tujuan Link Tombol
                  </label>
                  <input
                    id="banner-btn-link"
                    type="text"
                    name="buttonLink"
                    defaultValue="/dashboard/modules"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Upload Gambar / URL Gambar */}
              <div>
                <label
                  htmlFor="banner-image-file"
                  className="mb-1 block text-xs font-bold text-slate-800"
                >
                  Upload Gambar Sisi Kanan Banner{" "}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  id="banner-image-file"
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="block w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#072c4d] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white"
                />
                <input
                  type="text"
                  name="imageUrl"
                  value={imagePreview}
                  onChange={(e) => setImagePreview(e.target.value)}
                  placeholder="Atau tempel URL gambar (https://...)"
                  className="mt-2 h-10 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                />
                {state.fieldErrors?.imageUrl && (
                  <p className="mt-1 text-xs font-semibold text-red-700">
                    {state.fieldErrors.imageUrl}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setManageOpen(false)}
                  className="h-10 cursor-pointer rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="h-10 cursor-pointer rounded-xl bg-[#072c4d] px-5 text-xs font-bold text-white shadow-sm hover:bg-[#04182b] disabled:opacity-60"
                >
                  {isPending ? "Menyimpan..." : "Simpan Slide Banner"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
