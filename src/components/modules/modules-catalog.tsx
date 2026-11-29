"use client";

import { useActionState, useState, type ChangeEvent } from "react";
import Link from "next/link";
import {
  createModuleAction,
  deleteChapterAction,
  deleteModuleAction,
  toggleModulePublishAction,
  updateModuleFullAction,
  type ModuleActionState,
} from "@/app/actions/module-actions";

export type CatalogChapterInfo = {
  id: string;
  sortOrder: number;
  title: string;
  pdfUrl: string | null;
};

export type CatalogModuleItem = {
  id: string;
  slug: string;
  title: string;
  category: string;
  description: string;
  coverUrl?: string | null;
  freeChapterLimit: number;
  chapterCount: number;
  chapters: CatalogChapterInfo[];
  isPublished: boolean;
  themeIdx: number;
};

type ChapterPdfSlot = {
  title: string;
  pdfUrl: string;
  fileName: string;
  fileSizeKb: number;
  loading: boolean;
  error: string;
};

const CARD_GRADIENTS = [
  "bg-[linear-gradient(135deg,#04182b_0%,#072c4d_55%,#0c4f82_100%)]",
  "bg-[linear-gradient(135deg,#072c4d_0%,#0f5c9c_60%,#167ac6_100%)]",
  "bg-[linear-gradient(135deg,#06233d_0%,#0b4373_55%,#1268ad_100%)]",
];

const initialActionState: ModuleActionState = {};

export function ModulesCatalog({
  modules,
  isAdmin,
  initialQuery = "",
}: {
  modules: CatalogModuleItem[];
  isAdmin: boolean;
  initialQuery?: string;
}) {
  const [createOpen, setCreateOpen] = useState(false);

  // Modal Edit & Kelola Bab Cepat dari Kartu Modul (Khusus Admin)
  const [editingModule, setEditingModule] = useState<CatalogModuleItem | null>(
    null,
  );
  const [editNewSlots, setEditNewSlots] = useState<ChapterPdfSlot[]>([]);

  // Modal Konfirmasi Hapus Modul agar tidak terhapus tidak sengaja
  const [confirmDeleteModule, setConfirmDeleteModule] =
    useState<CatalogModuleItem | null>(null);

  // State Gambar Cover (Menyatu di Card Biru Ala Hero Banner)
  const [coverUrl, setCoverUrl] = useState("");
  const [coverLoading, setCoverLoading] = useState(false);
  const [coverError, setCoverError] = useState("");

  const [editCoverUrl, setEditCoverUrl] = useState("");
  const [editCoverLoading, setEditCoverLoading] = useState(false);
  const [editCoverError, setEditCoverError] = useState("");

  // Daftar Bab saat membuat modul baru (1 Bab = 1 File PDF)
  const [chapterSlots, setChapterSlots] = useState<ChapterPdfSlot[]>([
    {
      title: "Bab 1: ",
      pdfUrl: "",
      fileName: "",
      fileSizeKb: 0,
      loading: false,
      error: "",
    },
  ]);

  const [state, formAction, isPending] = useActionState(
    createModuleAction,
    initialActionState,
  );

  const [editState, editFormAction, isEditPending] = useActionState(
    updateModuleFullAction,
    initialActionState,
  );

  const normalizedQuery = initialQuery.trim().toLowerCase();

  const filteredModules = modules.filter((m) => {
    if (!normalizedQuery) return true;

    return (
      m.title.toLowerCase().includes(normalizedQuery) ||
      m.category.toLowerCase().includes(normalizedQuery) ||
      m.description.toLowerCase().includes(normalizedQuery)
    );
  });

  // ==================== HANDLER BAB PADA MODAL TAMBAH MODUL ====================
  function addChapterSlot() {
    setChapterSlots((prev) => [
      ...prev,
      {
        title: `Bab ${prev.length + 1}: `,
        pdfUrl: "",
        fileName: "",
        fileSizeKb: 0,
        loading: false,
        error: "",
      },
    ]);
  }

  function removeChapterSlot(index: number) {
    setChapterSlots((prev) => prev.filter((_, idx) => idx !== index));
  }

  function updateSlotTitle(index: number, title: string) {
    setChapterSlots((prev) =>
      prev.map((slot, idx) => (idx === index ? { ...slot, title } : slot)),
    );
  }

  async function handleSlotPdfUpload(
    index: number,
    e: ChangeEvent<HTMLInputElement>,
  ) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setChapterSlots((prev) =>
        prev.map((slot, idx) =>
          idx === index
            ? { ...slot, error: "Harap pilih file berformat .pdf" }
            : slot,
        ),
      );
      return;
    }

    setChapterSlots((prev) =>
      prev.map((slot, idx) =>
        idx === index
          ? { ...slot, loading: true, error: "", fileName: file.name }
          : slot,
      ),
    );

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

      const cleanFileName = file.name.replace(/\.pdf$/i, "");

      setChapterSlots((prev) =>
        prev.map((slot, idx) => {
          if (idx !== index) return slot;
          const autoTitle =
            slot.title.trim() === `Bab ${index + 1}:`
              ? `Bab ${index + 1}: ${cleanFileName}`
              : slot.title;

          return {
            ...slot,
            title: autoTitle,
            pdfUrl: String(data.url),
            fileSizeKb: Math.max(1, Math.round(file.size / 1024)),
            loading: false,
            error: "",
          };
        }),
      );
    } catch (err) {
      setChapterSlots((prev) =>
        prev.map((slot, idx) =>
          idx === index
            ? {
                ...slot,
                loading: false,
                error:
                  err instanceof Error
                    ? err.message
                    : "Gagal mengunggah file PDF.",
              }
            : slot,
        ),
      );
    }
  }

  // ==================== HANDLER UPLOAD GAMBAR COVER CARD BIRU (ALA HERO BANNER) ====================
  async function handleCoverImageUpload(
    e: ChangeEvent<HTMLInputElement>,
    mode: "create" | "edit",
  ) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      if (mode === "create") {
        setCoverError("Harap pilih file gambar (JPG, PNG, WEBP).");
      } else {
        setEditCoverError("Harap pilih file gambar (JPG, PNG, WEBP).");
      }
      return;
    }

    if (mode === "create") {
      setCoverLoading(true);
      setCoverError("");
    } else {
      setEditCoverLoading(true);
      setEditCoverError("");
    }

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
        throw new Error(data?.error || "Gagal mengunggah gambar cover.");
      }

      if (mode === "create") {
        setCoverUrl(String(data.url));
        setCoverLoading(false);
      } else {
        setEditCoverUrl(String(data.url));
        setEditCoverLoading(false);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal mengunggah gambar cover.";
      if (mode === "create") {
        setCoverLoading(false);
        setCoverError(msg);
      } else {
        setEditCoverLoading(false);
        setEditCoverError(msg);
      }
    }
  }

  // ==================== HANDLER BAB TAMBAHAN PADA MODAL EDIT MODUL ====================
  function openEditModal(mod: CatalogModuleItem) {
    setEditingModule(mod);
    setEditCoverUrl(mod.coverUrl ?? "");
    setEditCoverError("");
    setEditNewSlots([]);
  }

  function addEditChapterSlot() {
    const baseNum =
      (editingModule?.chapters.length ?? 0) + editNewSlots.length + 1;
    setEditNewSlots((prev) => [
      ...prev,
      {
        title: `Bab ${baseNum}: `,
        pdfUrl: "",
        fileName: "",
        fileSizeKb: 0,
        loading: false,
        error: "",
      },
    ]);
  }

  function removeEditChapterSlot(index: number) {
    setEditNewSlots((prev) => prev.filter((_, idx) => idx !== index));
  }

  function updateEditSlotTitle(index: number, title: string) {
    setEditNewSlots((prev) =>
      prev.map((slot, idx) => (idx === index ? { ...slot, title } : slot)),
    );
  }

  async function handleEditSlotPdfUpload(
    index: number,
    e: ChangeEvent<HTMLInputElement>,
  ) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setEditNewSlots((prev) =>
        prev.map((slot, idx) =>
          idx === index
            ? { ...slot, error: "Harap pilih file berformat .pdf" }
            : slot,
        ),
      );
      return;
    }

    setEditNewSlots((prev) =>
      prev.map((slot, idx) =>
        idx === index
          ? { ...slot, loading: true, error: "", fileName: file.name }
          : slot,
      ),
    );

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

      const cleanFileName = file.name.replace(/\.pdf$/i, "");
      const chapterNum = (editingModule?.chapters.length ?? 0) + index + 1;

      setEditNewSlots((prev) =>
        prev.map((slot, idx) => {
          if (idx !== index) return slot;
          const autoTitle =
            slot.title.trim() === `Bab ${chapterNum}:`
              ? `Bab ${chapterNum}: ${cleanFileName}`
              : slot.title;

          return {
            ...slot,
            title: autoTitle,
            pdfUrl: String(data.url),
            fileSizeKb: Math.max(1, Math.round(file.size / 1024)),
            loading: false,
            error: "",
          };
        }),
      );
    } catch (err) {
      setEditNewSlots((prev) =>
        prev.map((slot, idx) =>
          idx === index
            ? {
                ...slot,
                loading: false,
                error:
                  err instanceof Error
                    ? err.message
                    : "Gagal mengunggah file PDF.",
              }
            : slot,
        ),
      );
    }
  }

  const readyChaptersForSubmit = chapterSlots
    .filter((s) => s.title.trim().length >= 2 && s.pdfUrl.length >= 5)
    .map((s) => ({
      title: s.title.trim(),
      pdfUrl: s.pdfUrl,
    }));

  const readyEditNewChapters = editNewSlots
    .filter((s) => s.title.trim().length >= 2 && s.pdfUrl.length >= 5)
    .map((s) => ({
      title: s.title.trim(),
      pdfUrl: s.pdfUrl,
    }));

  return (
    <div className="space-y-6">
      {/* Navigasi Breadcrumb + Tombol Back (< Dashboard / Modul Pembelajaran / Kategori) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-600"
        >
          <Link
            href="/dashboard"
            title="Kembali ke Dashboard"
            aria-label="Kembali ke Dashboard"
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
            <span className="font-extrabold text-[#072c4d]">
              Modul Pembelajaran
            </span>
            {initialQuery.trim() && (
              <>
                <span aria-hidden="true" className="text-slate-300">
                  /
                </span>
                <span className="rounded-md bg-[#f04e18]/15 px-2 py-0.5 text-[11px] font-extrabold text-[#f04e18]">
                  &ldquo;{initialQuery.trim()}&rdquo;
                </span>
              </>
            )}
          </div>
        </nav>

        {/* Tombol Admin */}
        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="h-10 cursor-pointer rounded-full bg-[#072c4d] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[#04182b]"
            >
              + Tambah Modul Baru
            </button>
          </div>
        )}
      </div>

      {/* Grid Kartu Modul */}
      {filteredModules.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredModules.map((mod) => (
            <article
              key={mod.id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div>
                {/* Header Gradasi Biru Kartu + Gambar Menyatu Ala Hero Banner */}
                <div
                  className={`relative flex h-34 flex-col justify-between overflow-hidden p-4 text-white ${CARD_GRADIENTS[mod.themeIdx % 3]}`}
                >
                  {mod.coverUrl && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 right-0 w-[72%]"
                    >
                      <img
                        src={mod.coverUrl}
                        alt=""
                        style={{
                          WebkitMaskImage:
                            "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.2) 25%, rgba(0,0,0,0.8) 60%, black 90%)",
                          maskImage:
                            "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.2) 25%, rgba(0,0,0,0.8) 60%, black 90%)",
                        }}
                        className="h-full w-full object-cover object-center opacity-85"
                      />
                    </div>
                  )}

                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="inline-block rounded-md bg-[#f04e18] px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-white uppercase shadow-2xs">
                      {mod.category}
                    </span>

                    {/* Di Mode Admin: Tombol Toggle Cepat Published / Draft */}
                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={() =>
                          toggleModulePublishAction(mod.id, !mod.isPublished)
                        }
                        title="Klik untuk ubah status Published / Draft"
                        className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-extrabold backdrop-blur-xs transition ${
                          mod.isPublished
                            ? "bg-emerald-400/25 text-emerald-100 ring-1 ring-emerald-300/50 hover:bg-emerald-400/35"
                            : "bg-amber-400 text-slate-950 hover:bg-amber-300"
                        }`}
                      >
                        {mod.isPublished ? "● Published" : "● Draft"}
                      </button>
                    ) : null}
                  </div>

                  <div className="relative z-10">
                    <p className="line-clamp-2 max-w-[78%] text-sm leading-snug font-extrabold text-white drop-shadow-2xs">
                      {mod.title}
                    </p>
                  </div>
                </div>

                {/* Isi Kartu: Judul, Deskripsi & Ringkasan Bab */}
                <div className="p-4 pb-3">
                  <div className="mb-2 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-[#072c4d]">
                      {mod.chapterCount} Bab PDF
                    </span>
                    <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                      Gratis s/d Bab {mod.freeChapterLimit}
                    </span>
                  </div>

                  <h2 className="line-clamp-1 text-xs leading-relaxed font-extrabold text-slate-900">
                    {mod.title}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                    {mod.description}
                  </p>
                </div>
              </div>

              {/* ==================== FOOTER KARTU: TOMBOL LENGKAP ADMIN VS PESERTA ==================== */}
              {isAdmin ? (
                <div className="border-t border-slate-100 bg-slate-50/70 p-3">
                  <div className="grid grid-cols-2 gap-2">
                    {/* 1. Tombol Buka / Preview Modul */}
                    <Link
                      href={`/dashboard/modules/${mod.slug}`}
                      className="flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#072c4d] px-2.5 text-[11px] font-bold text-white shadow-2xs transition hover:bg-[#04182b]"
                    >
                      <svg
                        className="h-3.5 w-3.5 shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                        />
                      </svg>
                      <span>Buka Modul</span>
                    </Link>

                    {/* 2. Tombol Edit & Kelola Bab Cepat */}
                    <button
                      type="button"
                      onClick={() => openEditModal(mod)}
                      className="flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-800 shadow-2xs transition hover:border-[#072c4d] hover:text-[#072c4d]"
                    >
                      <svg
                        className="h-3.5 w-3.5 shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                        />
                      </svg>
                      <span>Edit &amp; Bab</span>
                    </button>

                    {/* 3. Tombol Jadikan Draft / Publish */}
                    <button
                      type="button"
                      onClick={() =>
                        toggleModulePublishAction(mod.id, !mod.isPublished)
                      }
                      className={`flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-bold transition ${
                        mod.isPublished
                          ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                          : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                      }`}
                    >
                      <svg
                        className="h-3.5 w-3.5 shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        aria-hidden="true"
                      >
                        {mod.isPublished ? (
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                          />
                        ) : (
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M5 13l4 4L19 7"
                          />
                        )}
                      </svg>
                      <span>
                        {mod.isPublished ? "Jadikan Draft" : "Publish"}
                      </span>
                    </button>

                    {/* 4. Tombol Hapus Modul (dengan Konfirmasi) */}
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteModule(mod)}
                      className="flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-2.5 text-[11px] font-bold text-red-700 transition hover:bg-red-100"
                    >
                      <svg
                        className="h-3.5 w-3.5 shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-2 flex items-center justify-between border-t border-slate-100 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-[#072c4d] text-[11px] font-bold text-white"
                    >
                      M
                    </span>
                    <div>
                      <p className="text-[11px] font-bold text-slate-800">
                        Tim Mentor Alumni
                      </p>
                    </div>
                  </div>

                  <Link
                    href={`/dashboard/modules/${mod.slug}`}
                    aria-label={`Buka ${mod.title}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0c4f82] text-white shadow-xs transition hover:bg-[#072c4d]"
                  >
                    <svg
                      className="h-3.5 w-3.5 translate-x-0.5"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                  </Link>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <p className="text-base font-extrabold text-slate-900">
            Belum Ada Modul Materi
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-600">
            {isAdmin
              ? "Klik tombol '+ Tambah Modul Baru' di kanan atas untuk membuat modul pembelajaran pertama Anda."
              : "Admin sedang menyiapkan modul materi terbaru. Silakan cek kembali nanti."}
          </p>
        </div>
      )}

      {/* ==================== MODAL ADMIN: EDIT MODUL & KELOLA BAB CEPAT DARI KARTU ==================== */}
      {isAdmin && editingModule && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Modul & Kelola Bab"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 text-slate-900 shadow-2xl sm:p-7">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Edit Modul &amp; Kelola Bab
                </h2>
                <p className="text-xs text-slate-600">
                  Ubah judul, kategori, batas bab gratis, atau tambah/hapus bab
                  langsung dari sini.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingModule(null)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <form
              key={editingModule.id}
              action={editFormAction}
              noValidate
              className="mt-5 space-y-4"
            >
              <input type="hidden" name="moduleId" value={editingModule.id} />
              <input
                type="hidden"
                name="chaptersJson"
                value={
                  readyEditNewChapters.length > 0
                    ? JSON.stringify(readyEditNewChapters)
                    : ""
                }
              />

              {editState.success && (
                <div
                  role="status"
                  className="rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900"
                >
                  {editState.success}
                </div>
              )}

              <div>
                <label
                  htmlFor="edit-mod-title"
                  className="mb-1 block text-xs font-bold text-slate-800"
                >
                  Judul Modul <span className="text-red-600">*</span>
                </label>
                <input
                  id="edit-mod-title"
                  type="text"
                  name="title"
                  required
                  defaultValue={editingModule.title}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                />
                {editState.fieldErrors?.title && (
                  <p className="mt-1 text-xs font-semibold text-red-700">
                    {editState.fieldErrors.title}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="edit-mod-cat"
                    className="mb-1 block text-xs font-bold text-slate-800"
                  >
                    Kategori <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="edit-mod-cat"
                    type="text"
                    name="category"
                    required
                    defaultValue={editingModule.category}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs uppercase text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                  />
                  {editState.fieldErrors?.category && (
                    <p className="mt-1 text-xs font-semibold text-red-700">
                      {editState.fieldErrors.category}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="edit-mod-limit"
                    className="mb-1 block text-xs font-bold text-slate-800"
                  >
                    Gratis Sampai Bab Ke- <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="edit-mod-limit"
                    type="number"
                    name="freeChapterLimit"
                    min={0}
                    max={100}
                    defaultValue={editingModule.freeChapterLimit}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs font-bold text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-mod-desc"
                  className="mb-1 block text-xs font-bold text-slate-800"
                >
                  Deskripsi Singkat <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="edit-mod-desc"
                  name="description"
                  rows={2}
                  required
                  defaultValue={editingModule.description}
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 p-3 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                />
                {editState.fieldErrors?.description && (
                  <p className="mt-1 text-xs font-semibold text-red-700">
                    {editState.fieldErrors.description}
                  </p>
                )}
              </div>

              {/* Upload Gambar Cover Card Biru (Menyatu Ala Hero Banner) */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label
                      htmlFor="edit-mod-cover"
                      className="block text-xs font-extrabold text-slate-900"
                    >
                      Gambar Cover Card Biru (Opsional — Menyatu Ala Hero Banner)
                    </label>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      Gambar akan ditempatkan di sisi kanan card biru dan menyatu
                      mulus dengan gradasi biru.
                    </p>
                  </div>
                  {editCoverUrl && (
                    <button
                      type="button"
                      onClick={() => setEditCoverUrl("")}
                      className="cursor-pointer rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100"
                    >
                      Hapus Gambar
                    </button>
                  )}
                </div>

                <input type="hidden" name="coverUrl" value={editCoverUrl} />
                <input
                  id="edit-mod-cover"
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleCoverImageUpload(e, "edit")}
                  className="mt-2.5 block w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[#072c4d] file:px-3 file:py-1 file:text-xs file:font-bold file:text-white"
                />

                {editCoverLoading && (
                  <p className="mt-2 text-xs font-bold text-[#072c4d]">
                    Sedang mengunggah gambar cover...
                  </p>
                )}
                {editCoverError && (
                  <p className="mt-2 text-xs font-semibold text-red-700">
                    {editCoverError}
                  </p>
                )}

                {editCoverUrl && (
                  <div className="relative mt-3 flex h-28 flex-col justify-between overflow-hidden rounded-2xl bg-[#072c4d] p-3.5 text-white shadow-sm">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 right-0 w-[70%]"
                    >
                      <img
                        src={editCoverUrl}
                        alt="Preview cover card biru"
                        style={{
                          WebkitMaskImage:
                            "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.2) 25%, rgba(0,0,0,0.8) 60%, black 90%)",
                          maskImage:
                            "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.2) 25%, rgba(0,0,0,0.8) 60%, black 90%)",
                        }}
                        className="h-full w-full object-cover object-center opacity-85"
                      />
                    </div>
                    <span className="relative z-10 w-fit rounded-md bg-[#f04e18] px-2 py-0.5 text-[10px] font-extrabold uppercase">
                      {editingModule.category || "KATEGORI"}
                    </span>
                    <p className="relative z-10 line-clamp-1 max-w-[75%] text-xs font-extrabold text-white">
                      Preview Tampilan Card Biru Modul
                    </p>
                  </div>
                )}
              </div>

              {/* Daftar Bab yang Sudah Ada di Modul Ini */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-extrabold text-slate-900">
                      Daftar Bab Saat Ini ({editingModule.chapters.length} Bab)
                    </p>
                    <p className="text-[11px] text-slate-600">
                       Anda dapat menghapus bab lama atau menambah file PDF bab
                      baru di bawah.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addEditChapterSlot}
                    className="h-8 cursor-pointer rounded-xl bg-[#072c4d] px-3 text-xs font-bold text-white transition hover:bg-[#04182b]"
                  >
                    + Tambah Bab Baru
                  </button>
                </div>

                {editingModule.chapters.length > 0 ? (
                  <div className="mt-3 space-y-2">
                    {editingModule.chapters.map((ch) => (
                      <div
                        key={ch.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className="rounded-md bg-[#072c4d] px-2 py-0.5 text-[10px] font-extrabold text-white">
                            Bab {ch.sortOrder}
                          </span>
                          <span className="truncate text-xs font-bold text-slate-800">
                            {ch.title}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteChapterAction(
                              ch.id,
                              editingModule.id,
                              editingModule.slug,
                            );
                            setEditingModule((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    chapters: prev.chapters
                                      .filter((item) => item.id !== ch.id)
                                      .map((item, i) => ({
                                        ...item,
                                        sortOrder: i + 1,
                                      })),
                                  }
                                : null,
                            );
                          }}
                          className="shrink-0 cursor-pointer rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100"
                        >
                          Hapus Bab
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-center text-xs text-slate-500">
                    Belum ada bab pada modul ini.
                  </p>
                )}

                {/* Slot Bab Baru Tambahan di dalam Modal Edit */}
                {editNewSlots.length > 0 && (
                  <div className="mt-3 space-y-3 border-t border-slate-200 pt-3">
                    {editNewSlots.map((slot, idx) => {
                      const nextNumber = editingModule.chapters.length + idx + 1;
                      return (
                        <div
                          key={idx}
                          className="rounded-2xl border border-sky-200 bg-white p-3.5 shadow-2xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-lg bg-[#f04e18] px-2.5 py-1 text-[11px] font-extrabold text-white">
                              Bab Baru {nextNumber}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeEditChapterSlot(idx)}
                              className="cursor-pointer rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100"
                            >
                              Batal
                            </button>
                          </div>

                          <div className="mt-2.5">
                            <input
                              type="text"
                              value={slot.title}
                              onChange={(e) =>
                                updateEditSlotTitle(idx, e.target.value)
                              }
                              placeholder={`Judul Bab ${nextNumber}`}
                              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                            />
                          </div>

                          <div className="mt-2">
                            <input
                              type="file"
                              accept="application/pdf,.pdf"
                              onChange={(e) => handleEditSlotPdfUpload(idx, e)}
                              className="block w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[#072c4d] file:px-3 file:py-1 file:text-xs file:font-bold file:text-white"
                            />
                          </div>

                          {slot.loading && (
                            <p className="mt-1.5 text-xs font-bold text-[#072c4d]">
                              Sedang mengunggah PDF...
                            </p>
                          )}
                          {slot.error && (
                            <p className="mt-1.5 text-xs font-semibold text-red-700">
                              {slot.error}
                            </p>
                          )}
                          {slot.pdfUrl && !slot.loading && (
                            <p className="mt-1.5 text-[11px] font-bold text-emerald-700">
                              ✓ {slot.fileName} siap ditambahkan ({slot.fileSizeKb}{" "}
                              KB)
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <label
                htmlFor="edit-mod-publish"
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-800 select-none"
              >
                <input
                  id="edit-mod-publish"
                  type="checkbox"
                  name="isPublished"
                  defaultChecked={editingModule.isPublished}
                  className="h-4 w-4 rounded accent-[#072c4d]"
                />
                <span>Tampilkan modul ini ke peserta (Published)</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingModule(null)}
                  className="h-10 cursor-pointer rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={isEditPending}
                  className="h-10 cursor-pointer rounded-xl bg-[#072c4d] px-5 text-xs font-bold text-white shadow-sm hover:bg-[#04182b] disabled:opacity-60"
                >
                  {isEditPending ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL KONFIRMASI HAPUS MODUL (ADMIN) ==================== */}
      {isAdmin && confirmDeleteModule && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi Hapus Modul"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-700">
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </div>
            <h3 className="mt-3 text-base font-extrabold text-slate-900">
              Hapus Modul Ini?
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Anda yakin ingin menghapus modul{" "}
              <strong>{confirmDeleteModule.title}</strong> beserta seluruh{" "}
              <strong>{confirmDeleteModule.chapterCount} bab PDF</strong> di
              dalamnya? Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="mt-5 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteModule(null)}
                className="h-10 flex-1 cursor-pointer rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = confirmDeleteModule.id;
                  setConfirmDeleteModule(null);
                  await deleteModuleAction(id);
                }}
                className="h-10 flex-1 cursor-pointer rounded-xl bg-red-600 px-4 text-xs font-bold text-white shadow-xs hover:bg-red-700"
              >
                Ya, Hapus Modul
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL ADMIN: TAMBAH MODUL BARU ==================== */}
      {isAdmin && createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tambah Modul Baru"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 text-slate-900 shadow-2xl sm:p-7">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Tambah Modul Materi Baru
                </h2>
                <p className="text-xs text-slate-600">
                  Atur info modul dan kirim file PDF terpisah untuk setiap babnya.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <form action={formAction} noValidate className="mt-5 space-y-4">
              <input
                type="hidden"
                name="chaptersJson"
                value={
                  readyChaptersForSubmit.length > 0
                    ? JSON.stringify(readyChaptersForSubmit)
                    : ""
                }
              />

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
                  htmlFor="mod-title"
                  className="mb-1 block text-xs font-bold text-slate-800"
                >
                  Judul Modul <span className="text-red-600">*</span>
                </label>
                <input
                  id="mod-title"
                  type="text"
                  name="title"
                  required
                  placeholder="Contoh: Modul TWK Nasionalisme & Bela Negara Terpadu"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                />
                {state.fieldErrors?.title && (
                  <p className="mt-1 text-xs font-semibold text-red-700">
                    {state.fieldErrors.title}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="mod-cat"
                    className="mb-1 block text-xs font-bold text-slate-800"
                  >
                    Kategori <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="mod-cat"
                    type="text"
                    name="category"
                    required
                    placeholder="Contoh: TWK KEDINASAN"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs uppercase text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                  />
                  {state.fieldErrors?.category && (
                    <p className="mt-1 text-xs font-semibold text-red-700">
                      {state.fieldErrors.category}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="mod-limit"
                    className="mb-1 block text-xs font-bold text-slate-800"
                  >
                    Gratis Sampai Bab Ke- <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="mod-limit"
                    type="number"
                    name="freeChapterLimit"
                    min={0}
                    max={100}
                    defaultValue={2}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 text-xs font-bold text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                  />
                  {state.fieldErrors?.freeChapterLimit && (
                    <p className="mt-1 text-xs font-semibold text-red-700">
                      {state.fieldErrors.freeChapterLimit}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="mod-desc"
                  className="mb-1 block text-xs font-bold text-slate-800"
                >
                  Deskripsi Singkat <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="mod-desc"
                  name="description"
                  rows={2}
                  required
                  placeholder="Ringkasan materi yang akan dipelajari peserta di dalam modul ini..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 p-3 text-xs text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                />
                {state.fieldErrors?.description && (
                  <p className="mt-1 text-xs font-semibold text-red-700">
                    {state.fieldErrors.description}
                  </p>
                )}
              </div>

              {/* ==================== UPLOAD GAMBAR COVER CARD BIRU (ALA HERO BANNER) ==================== */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label
                      htmlFor="mod-cover-file"
                      className="block text-xs font-extrabold text-slate-900"
                    >
                      Import Gambar Card Biru (Opsional — Menyatu Ala Hero Banner)
                    </label>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      Pilih gambar ilustrasi/foto untuk bagian kanan card biru
                      modul (otomatis menyatu dengan gradasi biru seperti Hero
                      Banner).
                    </p>
                  </div>
                  {coverUrl && (
                    <button
                      type="button"
                      onClick={() => setCoverUrl("")}
                      className="cursor-pointer rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100"
                    >
                      Hapus Gambar
                    </button>
                  )}
                </div>

                <input type="hidden" name="coverUrl" value={coverUrl} />
                <input
                  id="mod-cover-file"
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleCoverImageUpload(e, "create")}
                  className="mt-2.5 block w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[#072c4d] file:px-3 file:py-1 file:text-xs file:font-bold file:text-white"
                />

                {coverLoading && (
                  <p className="mt-2 text-xs font-bold text-[#072c4d]">
                    Sedang mengunggah gambar cover...
                  </p>
                )}
                {coverError && (
                  <p className="mt-2 text-xs font-semibold text-red-700">
                    {coverError}
                  </p>
                )}

                {coverUrl && (
                  <div className="relative mt-3 flex h-28 flex-col justify-between overflow-hidden rounded-2xl bg-[#072c4d] p-3.5 text-white shadow-sm">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 right-0 w-[70%]"
                    >
                      <img
                        src={coverUrl}
                        alt="Preview cover card biru"
                        style={{
                          WebkitMaskImage:
                            "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.2) 25%, rgba(0,0,0,0.8) 60%, black 90%)",
                          maskImage:
                            "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.2) 25%, rgba(0,0,0,0.8) 60%, black 90%)",
                        }}
                        className="h-full w-full object-cover object-center opacity-85"
                      />
                    </div>
                    <span className="relative z-10 w-fit rounded-md bg-[#f04e18] px-2 py-0.5 text-[10px] font-extrabold uppercase">
                      PREVIEW CARD
                    </span>
                    <p className="relative z-10 line-clamp-1 max-w-[75%] text-xs font-extrabold text-white">
                      Gambar Menyatu di Sisi Kanan Card Biru
                    </p>
                  </div>
                )}
              </div>

              {/* ==================== UPLOAD PDF TERPISAH TIAP BAB ==================== */}
              <div className="rounded-2xl border border-[#0c4f82]/30 bg-sky-50/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-[#072c4d]">
                      Daftar Bab &amp; Upload PDF Per Bab (1 Bab = 1 File PDF)
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600">
                      Setiap bab dikirimkan file PDF-nya masing-masing lalu
                      disambung otomatis ke bawah saat dibuka peserta.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addChapterSlot}
                    className="h-8 cursor-pointer rounded-xl bg-[#072c4d] px-3 text-xs font-bold text-white shadow-2xs transition hover:bg-[#04182b]"
                  >
                    + Tambah Bab {chapterSlots.length + 1}
                  </button>
                </div>

                <div className="mt-3 space-y-3">
                  {chapterSlots.map((slot, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-lg bg-[#072c4d] px-2.5 py-1 text-[11px] font-extrabold text-white">
                          Bab {idx + 1}
                        </span>

                        {chapterSlots.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeChapterSlot(idx)}
                            className="cursor-pointer rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100"
                          >
                            Hapus Bab {idx + 1}
                          </button>
                        )}
                      </div>

                      {/* Input Judul Bab */}
                      <div className="mt-2.5">
                        <label
                          htmlFor={`slot-title-${idx}`}
                          className="mb-1 block text-[11px] font-bold text-slate-700"
                        >
                          Judul Bab {idx + 1}
                        </label>
                        <input
                          id={`slot-title-${idx}`}
                          type="text"
                          value={slot.title}
                          onChange={(e) => updateSlotTitle(idx, e.target.value)}
                          placeholder={`Contoh: Bab ${idx + 1}: Konsep Dasar Materi`}
                          className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
                        />
                      </div>

                      {/* Pilih File PDF Khusus Bab Ini */}
                      <div className="mt-2.5">
                        <label
                          htmlFor={`slot-pdf-${idx}`}
                          className="mb-1 block text-[11px] font-bold text-slate-700"
                        >
                          File PDF Materi Bab {idx + 1} (.pdf)
                        </label>
                        <input
                          id={`slot-pdf-${idx}`}
                          type="file"
                          accept="application/pdf,.pdf"
                          onChange={(e) => handleSlotPdfUpload(idx, e)}
                          className="block w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[#072c4d] file:px-3 file:py-1 file:text-xs file:font-bold file:text-white"
                        />
                      </div>

                      {slot.loading && (
                        <p className="mt-2 text-xs font-bold text-[#072c4d]">
                          Sedang mengunggah file PDF Bab {idx + 1}...
                        </p>
                      )}

                      {slot.error && (
                        <p className="mt-2 text-xs font-semibold text-red-700">
                          {slot.error}
                        </p>
                      )}

                      {slot.pdfUrl && !slot.loading && (
                        <div className="mt-2 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-800">
                          <span className="truncate">
                            ✓ {slot.fileName} siap ditampilkan ({slot.fileSizeKb} KB)
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <label
                htmlFor="mod-publish"
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-800 select-none"
              >
                <input
                  id="mod-publish"
                  type="checkbox"
                  name="isPublished"
                  defaultChecked
                  className="h-4 w-4 rounded accent-[#072c4d]"
                />
                <span>Langsung tampilkan ke peserta (Published)</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="h-10 cursor-pointer rounded-xl border border-slate-300 px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="h-10 cursor-pointer rounded-xl bg-[#072c4d] px-5 text-xs font-bold text-white shadow-sm hover:bg-[#04182b] disabled:opacity-60"
                >
                  {isPending
                    ? "Menyimpan..."
                    : `Simpan Modul (${readyChaptersForSubmit.length} Bab)`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
