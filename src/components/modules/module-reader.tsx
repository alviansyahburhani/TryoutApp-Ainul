"use client";

import { useActionState, useEffect, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createChapterAction,
  deleteChapterAction,
  updateModuleSettingsAction,
  type ChapterActionState,
} from "@/app/actions/module-actions";
import { ProtectedPdfViewer } from "@/components/modules/protected-pdf-viewer";

export type ReaderChapterItem = {
  id: string;
  sortOrder: number;
  title: string;
  body: string;
  pdfUrl: string | null;
  videoUrl: string | null;
  isLocked: boolean; // true jika sortOrder > freeChapterLimit dan peserta belum Premium
};

const initialChapterState: ChapterActionState = {};

export function ModuleReader({
  moduleData,
  chapters,
  isAdmin,
  isPremium,
}: {
  moduleData: {
    id: string;
    slug: string;
    title: string;
    category: string;
    description: string;
    coverUrl?: string | null;
    freeChapterLimit: number;
    isPublished: boolean;
  };
  chapters: ReaderChapterItem[];
  isAdmin: boolean;
  isPremium: boolean;
}) {
  const router = useRouter();
  const [addChapterOpen, setAddChapterOpen] = useState(false);
  const [pdfDataUrl, setPdfDataUrl] = useState("");
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState("");
  const [pdfInfo, setPdfInfo] = useState("");

  async function handleSingleChapterPdfUpload(
    e: ChangeEvent<HTMLInputElement>,
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setPdfError("Harap pilih file berformat .pdf");
      return;
    }
    setPdfError("");
    setPdfInfo("");
    setPdfLoading(true);

    try {
      const uploadForm = new FormData();
      uploadForm.append("file", file);
      uploadForm.append("folder", "modules");

      const response = await fetch("/api/upload", {
        method: "POST",
        body: uploadForm,
      });

      const data = await response.json();
      if (!response.ok || !data?.url) {
        throw new Error(data?.error || "Gagal mengunggah file PDF.");
      }

      setPdfDataUrl(String(data.url));
      setPdfLoading(false);
      setPdfInfo(
        `✓ ${file.name} berhasil diunggah (${Math.max(1, Math.round(file.size / 1024))} KB)`,
      );
    } catch (err) {
      setPdfLoading(false);
      setPdfError(
        err instanceof Error ? err.message : "Gagal mengunggah file PDF.",
      );
    }
  }

  const [state, formAction, isPending] = useActionState(
    createChapterAction,
    initialChapterState,
  );

  // Otomatis tutup modal Tambah Bab & sinkronkan halaman tanpa reload ke-2
  useEffect(() => {
    if (state.success) {
      setAddChapterOpen(false);
      setPdfDataUrl("");
      setPdfInfo("");
      setPdfError("");
      router.refresh();
    }
  }, [state, router]);

  return (
    <div className="space-y-4">
      {/* ==================== 1 LOADER SAJA: OVERLAY BLUR SERASI DENGAN GLOBAL LOADING.TSX ==================== */}
      {isPending && (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="fixed inset-0 z-[80] flex min-h-screen flex-col items-center justify-center bg-white/70 px-4 backdrop-blur-md transition-all"
        >
          <div
            aria-hidden="true"
            className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-[#072c4d]"
          />
          <p className="mt-4 text-sm font-semibold text-[#072c4d]">
            Memuat halaman...
          </p>
        </div>
      )}

      {/* Navigasi Breadcrumb + Tombol Back (< Modul Pembelajaran / Kategori / Judul Modul) */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-600"
      >
        <Link
          href="/dashboard/modules"
          title="Kembali ke Modul Pembelajaran"
          aria-label="Kembali ke Modul Pembelajaran"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:border-[#072c4d] hover:bg-sky-50 hover:text-[#072c4d]"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 19l-7-7 7-7"
            />
          </svg>
        </Link>

        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 shadow-2xs">
          <Link
            href="/dashboard"
            className="text-slate-500 transition hover:text-[#072c4d]"
          >
            Dashboard
          </Link>
          <span aria-hidden="true" className="text-slate-300">
            /
          </span>
          <Link
            href="/dashboard/modules"
            className="text-slate-500 transition hover:text-[#072c4d]"
          >
            Modul Pembelajaran
          </Link>
          <span aria-hidden="true" className="text-slate-300">
            /
          </span>
          <span className="rounded-md bg-[#f04e18]/15 px-2 py-0.5 text-[11px] font-extrabold text-[#f04e18] uppercase">
            {moduleData.category}
          </span>
          <span aria-hidden="true" className="text-slate-300">
            /
          </span>
          <span className="max-w-[260px] truncate font-extrabold text-[#072c4d] sm:max-w-md">
            {moduleData.title}
          </span>
        </div>
      </nav>

      {/* Header Atas Modul (Rich Hero Layout, Badge Kategori Orange #f04e18, Fokus pada 3 Teks Utama + Gambar Menyatu Ala Hero Banner) */}
      <div className="relative overflow-hidden rounded-[28px] border border-[#0c4f82]/40 bg-[#072c4d] p-6 text-white shadow-xl sm:px-9 sm:py-8">
        {/* Gambar Cover Modul di Sisi Kanan yang Menyatu Mulus Ala Hero Banner */}
        {moduleData.coverUrl ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-full sm:w-[65%]"
          >
            <img
              src={moduleData.coverUrl}
              alt=""
              style={{
                WebkitMaskImage:
                  "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.15) 22%, rgba(0,0,0,0.75) 55%, black 85%)",
                maskImage:
                  "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.15) 22%, rgba(0,0,0,0.75) 55%, black 85%)",
              }}
              className="h-full w-full object-cover object-center opacity-50 sm:opacity-85"
            />
          </div>
        ) : (
          /* Ornamen Grid & Gelombang Geometris Halus jika modul tidak memakai gambar */
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute top-0 right-0 h-full w-[420px] text-sky-300/10"
            viewBox="0 0 400 220"
            fill="none"
          >
            <circle cx="330" cy="40" r="115" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="330" cy="40" r="78" stroke="currentColor" strokeWidth="1.5" strokeDasharray="6 6" />
            <circle cx="330" cy="40" r="42" stroke="currentColor" strokeWidth="1.5" />
            <path
              d="M120 220C180 155 265 135 400 150"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M175 220C225 175 300 165 400 180"
              stroke="currentColor"
              strokeWidth="1.5"
            />
          </svg>
        )}

        {/* Pendar Cahaya Dekoratif */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-12 h-64 w-64 rounded-full bg-sky-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-16 h-56 w-56 rounded-full bg-[#f04e18]/20 blur-3xl"
        />

        {/* Pita Aksen Vertikal Orange di Sisi Kiri */}
        <div
          aria-hidden="true"
          className="absolute top-6 bottom-6 left-0 w-1.5 rounded-r-full bg-[#f04e18] shadow-[0_0_14px_#f04e18]"
        />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          {/* Blok Utama Kiri: Ikon Buku 3D + 3 Elemen Teks (Badge Orange TIU, Judul, Deskripsi) */}
          <div className="flex items-start gap-4 sm:items-center sm:gap-6">

            {/* Hanya 3 Teks: Badge Kategori Orange + Judul + Deskripsi */}
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f04e18] px-3.5 py-1 text-[11px] font-extrabold tracking-wider text-white uppercase shadow-[0_4px_14px_rgba(240,78,24,0.45)]">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-white"
                />
                {moduleData.category}
              </span>

              <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white drop-shadow-2xs sm:text-[28px] sm:leading-tight">
                {moduleData.title}
              </h1>

              <p className="mt-1.5 border-l-2 border-sky-300/35 pl-3 text-xs leading-relaxed text-sky-100/90 sm:text-sm">
                {moduleData.description}
              </p>
            </div>
          </div>

          {/* Panel Kontrol Cepat Admin (Hanya Muncul untuk Role ADMIN) */}
          {isAdmin && (
            <div className="flex flex-col gap-2.5 rounded-2xl border border-white/20 bg-[#04182b]/55 p-4 shadow-lg backdrop-blur-md">
              <form
                action={updateModuleSettingsAction}
                className="flex flex-wrap items-center gap-2.5"
              >
                <input type="hidden" name="moduleId" value={moduleData.id} />
                <label
                  htmlFor="limit-input"
                  className="text-xs font-bold text-sky-100"
                >
                  Gratis s/d Bab:
                </label>
                <input
                  id="limit-input"
                  type="number"
                  name="freeChapterLimit"
                  min={0}
                  max={100}
                  defaultValue={moduleData.freeChapterLimit}
                  className="h-8 w-16 rounded-lg border border-white/25 bg-white px-2 text-center text-xs font-extrabold text-slate-900"
                />
                <label className="flex items-center gap-1.5 text-xs font-semibold text-sky-100">
                  <input
                    type="checkbox"
                    name="isPublished"
                    defaultChecked={moduleData.isPublished}
                    className="h-3.5 w-3.5 accent-[#f04e18]"
                  />
                  Published
                </label>
                <button
                  type="submit"
                  className="h-8 cursor-pointer rounded-lg bg-white px-3 text-xs font-bold text-[#072c4d] transition hover:bg-sky-50"
                >
                  Simpan Batas
                </button>
              </form>

              <button
                type="button"
                onClick={() => setAddChapterOpen(true)}
                className="h-9 w-full cursor-pointer rounded-xl bg-[#f04e18] px-3 text-xs font-bold text-white shadow-xs transition hover:bg-[#d94110]"
              >
                + Tambah Bab Baru (Upload PDF Bab)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ==================== AREA BACA MENYAMBUNG KE BAWAH ALA SCRIBD ==================== */}
      <section aria-live="polite">
        {chapters.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white py-14 text-center shadow-xs">
            <p className="text-sm font-bold text-slate-800">
              Belum ada materi bab yang diunggah pada modul ini.
            </p>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setAddChapterOpen(true)}
                className="mt-4 h-10 cursor-pointer rounded-full bg-[#072c4d] px-5 text-xs font-bold text-white"
              >
                + Tambah Bab Pertama
              </button>
            )}
          </div>
        ) : (
          <ProtectedPdfViewer
            chapters={chapters}
            freeChapterLimit={moduleData.freeChapterLimit}
            moduleTitle={moduleData.title}
            isAdmin={isAdmin}
            onDeleteChapter={(chapterId) =>
              deleteChapterAction(chapterId, moduleData.id, moduleData.slug)
            }
          />
        )}
      </section>

      {/* Modal Admin: Tambah Bab Materi (Upload 1 File PDF Khusus Bab Ini) */}
      {isAdmin && addChapterOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tambah Bab Materi"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 text-slate-900 shadow-2xl sm:p-7">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Tambah Bab Materi ke-{chapters.length + 1}
                </h2>
                <p className="text-xs text-slate-600">
                  Upload file PDF khusus untuk Bab {chapters.length + 1} ini.
                  Otomatis disambung ke bawah Bab {chapters.length || 1}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddChapterOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <form action={formAction} noValidate className="mt-5 space-y-4">
              <input type="hidden" name="moduleId" value={moduleData.id} />
              <input type="hidden" name="moduleSlug" value={moduleData.slug} />

              {state.success && (
                <div
                  role="status"
                  className="rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900"
                >
                  {state.success}
                </div>
              )}

              <div>
                <label
                  htmlFor="ch-title"
                  className="mb-1 block text-xs font-bold text-slate-800"
                >
                  Judul Bab {chapters.length + 1}{" "}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  id="ch-title"
                  type="text"
                  name="title"
                  required
                  placeholder={`Contoh: Bab ${chapters.length + 1}: Konsep & Strategi Penyelesaian`}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                />
                {state.fieldErrors?.title && (
                  <p className="mt-1 text-xs font-semibold text-red-700">
                    {state.fieldErrors.title}
                  </p>
                )}
              </div>

              {/* Upload File PDF Khusus Bab Ini */}
              <div className="rounded-2xl border border-dashed border-[#0c4f82]/50 bg-sky-50/40 p-3.5">
                <label
                  htmlFor="ch-pdf-file"
                  className="block text-xs font-bold text-[#072c4d]"
                >
                  Upload File PDF Materi Bab {chapters.length + 1} (.pdf){" "}
                  <span className="text-red-600">*</span>
                </label>
                <p className="mt-0.5 text-[11px] text-slate-600">
                  Pilih file PDF untuk bab ini. File PDF akan disambung otomatis
                  di bawah bab sebelumnya dan diproteksi dari download.
                </p>
                <input
                  id="ch-pdf-file"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleSingleChapterPdfUpload}
                  className="mt-2.5 block w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[#072c4d] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white"
                />
                <input type="hidden" name="pdfUrl" value={pdfDataUrl} />
                <input type="hidden" name="body" value="" />

                {pdfLoading && (
                  <p className="mt-2 text-xs font-bold text-[#072c4d]">
                    Sedang mengunggah file PDF...
                  </p>
                )}
                {pdfError && (
                  <p className="mt-2 text-xs font-semibold text-red-700">
                    {pdfError}
                  </p>
                )}
                {pdfInfo && (
                  <p className="mt-2 text-xs font-bold text-emerald-800">
                    {pdfInfo}
                  </p>
                )}
                {state.fieldErrors?.pdfUrl && (
                  <p className="mt-1 text-xs font-semibold text-red-700">
                    {state.fieldErrors.pdfUrl}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="ch-video"
                  className="mb-1 block text-xs font-bold text-slate-800"
                >
                  Link Video YouTube Pembahasan Bab Ini (Opsional)
                </label>
                <input
                  id="ch-video"
                  type="url"
                  name="videoUrl"
                  placeholder="https://youtube.com/..."
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddChapterOpen(false)}
                  className="h-10 cursor-pointer rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="h-10 cursor-pointer rounded-xl bg-[#072c4d] px-5 text-xs font-bold text-white shadow-sm hover:bg-[#04182b] disabled:opacity-60"
                >
                  {isPending ? "Menyimpan..." : "Simpan Bab"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
