"use client";

import { useActionState, useEffect, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  deleteBannerAction,
  saveBannerAction,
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
  const router = useRouter();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);

  // State form Tambah / Edit Slide
  const [editingSlideId, setEditingSlideId] = useState<string>("");
  const [headingInput, setHeadingInput] = useState("");
  const [descInput, setDescInput] = useState("");
  const [btnTextInput, setBtnTextInput] = useState("Continue Learning");
  const [btnLinkInput, setBtnLinkInput] = useState("/dashboard/modules");
  const [imagePreview, setImagePreview] = useState("");
  const [uploadingImg, setUploadingImg] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const [state, formAction, isPending] = useActionState(
    saveBannerAction,
    initialActionState,
  );

  const safeSlides = slides.length > 0 ? slides : [];
  const currentIndex = activeIndex >= safeSlides.length ? 0 : activeIndex;
  const current = safeSlides[currentIndex];
  const isUsingDefaultPreview = safeSlides.every((s) =>
    s.id.startsWith("default-"),
  );

  useEffect(() => {
    if (safeSlides.length <= 1 || isPaused || manageOpen) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % safeSlides.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [safeSlides.length, isPaused, manageOpen]);

  useEffect(() => {
    if (state.success) {
      resetBannerForm();
      router.refresh();
    }
  }, [state.success, router]);

  function resetBannerForm() {
    setEditingSlideId("");
    setHeadingInput("");
    setDescInput("");
    setBtnTextInput("Continue Learning");
    setBtnLinkInput("/dashboard/modules");
    setImagePreview("");
    setUploadError("");
  }

  function startEditSlide(s: BannerSlideItem) {
    setEditingSlideId(s.id.startsWith("default-") ? "" : s.id);
    setHeadingInput(s.heading);
    setDescInput(s.description);
    setBtnTextInput(s.buttonText || "Continue Learning");
    setBtnLinkInput(s.buttonLink || "/dashboard/modules");
    setImagePreview(s.imageUrl);
    setUploadError("");
  }

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadError("");
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "banners");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (res.ok && data?.url) {
        setImagePreview(String(data.url));
      } else {
        setUploadError(data?.error || "Gagal mengunggah gambar banner.");
      }
    } catch {
      setUploadError("Terjadi kesalahan jaringan saat mengunggah gambar.");
    } finally {
      setUploadingImg(false);
    }
  }

  if (!current) return null;

  return (
    <section
      aria-label="Informasi dan pengumuman utama"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative min-h-[225px] overflow-hidden rounded-3xl bg-[#072c4d] text-white shadow-lg sm:min-h-[250px]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#0c4f82]/60 blur-3xl"
      />

      {/* Gambar Kanan Menyatu Mulus dengan Alpha Mask */}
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

      {/* Konten Utama Hero Banner */}
      <div className="relative z-10 flex h-full flex-col justify-between p-6 sm:p-8">
        {/* Bar Kontrol Kelola Banner yang Jelas & Kontras Khusus Admin */}
        {isAdmin && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#04182b]/80 px-3.5 py-1.5 text-[11px] font-bold text-sky-100 shadow-sm backdrop-blur-md">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  isUsingDefaultPreview ? "bg-amber-400" : "bg-emerald-400"
                }`}
              />
              <span>
                {isUsingDefaultPreview
                  ? `Banner Contoh (${currentIndex + 1}/${safeSlides.length})`
                  : `Banner Aktif Peserta (${currentIndex + 1}/${safeSlides.length})`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!current.id.startsWith("default-") && (
                <button
                  type="button"
                  onClick={() => {
                    startEditSlide(current);
                    setManageOpen(true);
                  }}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/30 bg-[#04182b]/75 px-3.5 text-xs font-extrabold text-white shadow-sm backdrop-blur-md transition hover:bg-white hover:text-[#072c4d]"
                >
                  Edit Slide Ini
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  resetBannerForm();
                  setManageOpen(true);
                }}
                className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-[#f04e18] px-4 text-xs font-extrabold text-white shadow-[0_6px_18px_rgba(240,78,24,0.45)] ring-2 ring-white/25 transition hover:bg-[#d94110]"
              >
                <svg
                  className="h-3.5 w-3.5 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <polyline points="21 15 16 10 5 21" />
                </svg>
                <span>Kelola Banner ({safeSlides.length})</span>
              </button>
            </div>
          </div>
        )}

        <div className="max-w-md space-y-2">
          <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-white drop-shadow-xs sm:text-3xl">
            {current.heading}
          </h1>

          <p className="text-xs leading-relaxed font-medium text-sky-100/95 sm:text-sm">
            {current.description}
          </p>

          <div className="pt-3">
            <Link
              href={current.buttonLink || "/dashboard/modules"}
              className="inline-flex h-11 items-center justify-center rounded-full bg-white px-6 text-xs font-extrabold text-[#072c4d] shadow-md transition hover:bg-sky-50"
            >
              {current.buttonText || "Continue Learning"}
            </Link>
          </div>
        </div>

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

      {/* Modal Admin: Kelola Slide Banner (Tambah, Edit, & Hapus) */}
      {isAdmin && manageOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Kelola Banner Dashboard"
          className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 text-slate-900 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Kelola Slide Banner Peserta
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Banner ini tampil paling atas di Dashboard seluruh peserta. Jika ada 2 slide atau lebih, otomatis berganti tiap 5 detik.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManageOpen(false)}
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            {/* Daftar Slide Aktif Saat Ini */}
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold text-slate-700">
                  Daftar Slide Saat Ini ({safeSlides.length})
                </p>
                {isUsingDefaultPreview && (
                  <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    Masih menampilkan slide contoh bawaan
                  </span>
                )}
              </div>

              {safeSlides.map((s, idx) => {
                const isDefault = s.id.startsWith("default-");
                const isBeingEdited = editingSlideId === s.id;

                return (
                  <div
                    key={s.id}
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-2.5 ${
                      isBeingEdited
                        ? "border-[#072c4d] bg-sky-50/60"
                        : "border-slate-200 bg-slate-50"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <img
                        src={s.imageUrl}
                        alt=""
                        className="h-12 w-18 shrink-0 rounded-xl border border-slate-200 object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-slate-900">
                          {idx + 1}. {s.heading}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          Tombol: {s.buttonText} ({s.buttonLink})
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEditSlide(s)}
                        className="cursor-pointer rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#072c4d] hover:bg-sky-50"
                      >
                        {isDefault ? "Jadikan Template" : "Edit"}
                      </button>

                      {!isDefault && (
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteBannerAction(s.id);
                            if (editingSlideId === s.id) resetBannerForm();
                            router.refresh();
                          }}
                          className="cursor-pointer rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-extrabold text-red-700 hover:bg-red-100"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Form Tambah / Edit Slide */}
            <form
              action={formAction}
              noValidate
              className="mt-6 space-y-3.5 border-t border-slate-200 pt-5"
            >
              <input type="hidden" name="id" value={editingSlideId} />

              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[#072c4d] uppercase">
                  {editingSlideId
                    ? "Edit Slide Banner Terpilih"
                    : "+ Tambah Slide Banner Baru"}
                </p>
                {editingSlideId && (
                  <button
                    type="button"
                    onClick={resetBannerForm}
                    className="cursor-pointer text-xs font-bold text-[#f04e18] underline"
                  >
                    Batal Edit (Buat Baru)
                  </button>
                )}
              </div>

              {(state.error || uploadError) && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800"
                >
                  {uploadError || state.error}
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

              <div>
                <label
                  htmlFor="banner-heading"
                  className="mb-1 block text-xs font-bold text-slate-800"
                >
                  Judul Utama Banner <span className="text-red-600">*</span>
                </label>
                <input
                  id="banner-heading"
                  type="text"
                  name="heading"
                  required
                  value={headingInput}
                  onChange={(e) => setHeadingInput(e.target.value)}
                  placeholder="Contoh: Batch Baru Bimbingan SKD Kedinasan Dibuka!"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                />
                {state.fieldErrors?.heading && (
                  <p className="mt-1 text-xs font-semibold text-red-700">
                    {state.fieldErrors.heading}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="banner-description"
                  className="mb-1 block text-xs font-bold text-slate-800"
                >
                  Deskripsi Singkat <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="banner-description"
                  name="description"
                  rows={2}
                  required
                  value={descInput}
                  onChange={(e) => setDescInput(e.target.value)}
                  placeholder="Contoh: Ikuti simulasi CAT terstruktur dan sesi konsultasi bersama mentor alumni."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                />
                {state.fieldErrors?.description && (
                  <p className="mt-1 text-xs font-semibold text-red-700">
                    {state.fieldErrors.description}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="banner-btn-text"
                    className="mb-1 block text-xs font-bold text-slate-800"
                  >
                    Teks Tombol Aksi
                  </label>
                  <input
                    id="banner-btn-text"
                    type="text"
                    name="buttonText"
                    value={btnTextInput}
                    onChange={(e) => setBtnTextInput(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="banner-btn-link"
                    className="mb-1 block text-xs font-bold text-slate-800"
                  >
                    Tujuan Link Saat Diklik
                  </label>
                  <input
                    id="banner-btn-link"
                    type="text"
                    name="buttonLink"
                    value={btnLinkInput}
                    onChange={(e) => setBtnLinkInput(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="banner-image-file"
                  className="mb-1 block text-xs font-bold text-slate-800"
                >
                  Gambar Sisi Kanan Banner{" "}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  id="banner-image-file"
                  type="file"
                  accept="image/*"
                  disabled={uploadingImg}
                  onChange={handleFileUpload}
                  className="block w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#072c4d] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white"
                />
                <input
                  type="text"
                  name="imageUrl"
                  value={imagePreview}
                  onChange={(e) => setImagePreview(e.target.value)}
                  placeholder={
                    uploadingImg
                      ? "Mengunggah gambar..."
                      : "Atau tempel URL gambar (https://...)"
                  }
                  className="mt-2 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                />
                {imagePreview && (
                  <img
                    src={imagePreview}
                    alt="Pratinjau gambar banner"
                    className="mt-2 h-24 w-full rounded-xl border border-slate-200 object-cover"
                  />
                )}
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
                  disabled={isPending || uploadingImg}
                  className="h-10 cursor-pointer rounded-xl bg-[#072c4d] px-5 text-xs font-extrabold text-white shadow-sm hover:bg-[#04182b] disabled:opacity-60"
                >
                  {isPending
                    ? "Menyimpan..."
                    : editingSlideId
                      ? "Simpan Perubahan Slide"
                      : "Tambahkan Slide Banner"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
