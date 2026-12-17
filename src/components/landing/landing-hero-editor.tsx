"use client";

import { useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { uploadFileClient } from "@/lib/client-upload";
import {
  resetLandingHeroImageAction,
  saveLandingHeroImageAction,
  type LandingStatsOverride,
} from "@/app/actions/landing-actions";
import {
  DEFAULT_ANNOUNCEMENT_TEXT,
  DEFAULT_HERO_TEXT,
  type LandingHeroTextConfig,
} from "@/lib/landing-defaults";

export function LandingSettingsForm({
  initialImageUrl,
  initialAnnouncementText,
  initialHeroText,
  initialStatsOverride,
  onSaved,
  onCancel,
  onDraftChange,
  showInlinePreview = true,
  showHeroTextControls = false,
  showStatsControls = false,
}: {
  initialImageUrl: string;
  initialAnnouncementText: string;
  initialHeroText?: LandingHeroTextConfig;
  initialStatsOverride?: LandingStatsOverride;
  onSaved?: (next: {
    imageUrl: string;
    announcementText: string;
    heroText: LandingHeroTextConfig;
    statsOverride?: LandingStatsOverride;
  }) => void;
  onCancel?: () => void;
  onDraftChange?: (draft: {
    imageUrl: string;
    announcementText: string;
    heroText: LandingHeroTextConfig;
  }) => void;
  showInlinePreview?: boolean;
  showHeroTextControls?: boolean;
  showStatsControls?: boolean;
}) {
  const router = useRouter();
  const [draftUrl, setDraftUrl] = useState(initialImageUrl);
  const [draftAnnouncement, setDraftAnnouncement] = useState(
    initialAnnouncementText || DEFAULT_ANNOUNCEMENT_TEXT,
  );
  const [heroTextDraft, setHeroTextDraft] = useState<LandingHeroTextConfig>(
    initialHeroText ?? { ...DEFAULT_HERO_TEXT },
  );
  const [statsDraft, setStatsDraft] = useState({
    modulesCount: initialStatsOverride?.modulesCount
      ? String(initialStatsOverride.modulesCount)
      : "",
    tryoutsCount: initialStatsOverride?.tryoutsCount
      ? String(initialStatsOverride.tryoutsCount)
      : "",
    questionsCount: initialStatsOverride?.questionsCount
      ? String(initialStatsOverride.questionsCount)
      : "",
    participantsCount: initialStatsOverride?.participantsCount
      ? String(initialStatsOverride.participantsCount)
      : "",
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function updateDraftUrl(nextUrl: string) {
    setDraftUrl(nextUrl);
    onDraftChange?.({
      imageUrl: nextUrl,
      announcementText: draftAnnouncement,
      heroText: heroTextDraft,
    });
  }

  function updateDraftAnnouncement(nextText: string) {
    setDraftAnnouncement(nextText);
    onDraftChange?.({
      imageUrl: draftUrl,
      announcementText: nextText,
      heroText: heroTextDraft,
    });
  }

  function updateHeroTextField(
    field: keyof LandingHeroTextConfig,
    value: string,
  ) {
    const nextHeroText = { ...heroTextDraft, [field]: value };
    setHeroTextDraft(nextHeroText);
    onDraftChange?.({
      imageUrl: draftUrl,
      announcementText: draftAnnouncement,
      heroText: nextHeroText,
    });
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFeedback({
        type: "error",
        text: "Harap pilih file gambar (JPG, PNG, WEBP).",
      });
      return;
    }

    setFeedback(null);
    setUploading(true);
    try {
      const res = await uploadFileClient({ file, folder: "banners" });
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error,
        });
        return;
      }
      updateDraftUrl(res.url);
      setFeedback({
        type: "success",
        text: "Gambar berhasil diunggah! Klik Simpan Pengaturan untuk menerapkan.",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat mengunggah gambar.",
      });
    } finally {
      setUploading(false);
    }
  }

  async function handleSave() {
    setFeedback(null);
    setSaving(true);
    try {
      const parsedStats: LandingStatsOverride | undefined = showStatsControls
        ? {
            modulesCount: statsDraft.modulesCount.trim()
              ? Number(statsDraft.modulesCount)
              : null,
            tryoutsCount: statsDraft.tryoutsCount.trim()
              ? Number(statsDraft.tryoutsCount)
              : null,
            questionsCount: statsDraft.questionsCount.trim()
              ? Number(statsDraft.questionsCount)
              : null,
            participantsCount: statsDraft.participantsCount.trim()
              ? Number(statsDraft.participantsCount)
              : null,
          }
        : undefined;

      const res = await saveLandingHeroImageAction({
        imageUrl: draftUrl,
        announcementText: draftAnnouncement,
        ...(showHeroTextControls ? { heroText: heroTextDraft } : {}),
        ...(parsedStats ? { statsOverride: parsedStats } : {}),
      });
      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error || "Gagal menyimpan pengaturan Landing Page.",
        });
        return;
      }
      const next = {
        imageUrl: res.imageUrl ?? "",
        announcementText: res.announcementText || draftAnnouncement,
        heroText: res.heroText ?? heroTextDraft,
        statsOverride: res.statsOverride,
      };
      setDraftUrl(next.imageUrl);
      setDraftAnnouncement(next.announcementText);
      setHeroTextDraft(next.heroText);
      onDraftChange?.(next);
      setFeedback({
        type: "success",
        text: "Pengaturan Landing Page berhasil disimpan dan diterapkan di halaman depan (/).",
      });
      onSaved?.(next);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleResetDefault() {
    setFeedback(null);
    setSaving(true);
    try {
      const res = await resetLandingHeroImageAction();
      if (res.ok) {
        const next = {
          imageUrl: res.imageUrl ?? "",
          announcementText:
            res.announcementText || DEFAULT_ANNOUNCEMENT_TEXT,
          heroText: res.heroText ?? { ...DEFAULT_HERO_TEXT },
          statsOverride: {},
        };
        setDraftUrl(next.imageUrl);
        setDraftAnnouncement(next.announcementText);
        setHeroTextDraft(next.heroText);
        setStatsDraft({
          modulesCount: "",
          tryoutsCount: "",
          questionsCount: "",
          participantsCount: "",
        });
        onDraftChange?.(next);
        setFeedback({
          type: "success",
          text: "Pengaturan Landing Page dikembalikan ke tampilan bawaan.",
        });
        onSaved?.(next);
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Gagal mengembalikan pengaturan bawaan.",
        });
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <div
          role="alert"
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
            feedback.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {showInlinePreview && (
        <div className="relative h-44 overflow-hidden rounded-2xl border border-slate-200 bg-[linear-gradient(125deg,#04182b_0%,#072c4d_52%,#0c4f82_100%)]">
          {draftUrl.trim() ? (
            <img
              src={draftUrl.trim()}
              alt="Pratinjau gambar hero"
              className="h-full w-full object-cover object-top"
            />
          ) : (
            <div className="flex h-full items-center justify-center px-4 text-center text-xs font-bold text-sky-100/80">
              Latar Biru Polos (Belum ada gambar Hero diunggah)
            </div>
          )}
        </div>
      )}

      <div>
        <label
          htmlFor="landing-hero-file"
          className="mb-1.5 block text-xs font-extrabold text-slate-800"
        >
          Unggah Gambar Hero Baru
        </label>
        <input
          id="landing-hero-file"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={uploading || saving}
          onChange={handleFileChange}
          className="block w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#072c4d] file:px-3.5 file:py-1.5 file:text-xs file:font-bold file:text-white hover:file:bg-[#04182b]"
        />
        {uploading && (
          <p className="mt-1.5 text-xs font-bold text-[#0c4f82]">
            Sedang mengunggah gambar...
          </p>
        )}
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="landing-hero-url"
            className="block text-xs font-extrabold text-slate-800"
          >
            Atau URL Gambar Hero (Kosongkan untuk Biru Polos)
          </label>
          {draftUrl.trim() && (
            <button
              type="button"
              onClick={() => updateDraftUrl("")}
              className="cursor-pointer text-[11px] font-bold text-red-600 hover:underline"
            >
              Kosongkan Gambar
            </button>
          )}
        </div>
        <input
          id="landing-hero-url"
          type="text"
          value={draftUrl}
          onChange={(e) => updateDraftUrl(e.target.value)}
          placeholder="Kosongkan untuk warna biru polos, atau isi https://..."
          className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-medium text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="landing-announcement-text"
          className="mb-1.5 block text-xs font-extrabold text-slate-800"
        >
          Teks Notifikasi Puncak Halaman Depan
        </label>
        <input
          id="landing-announcement-text"
          type="text"
          maxLength={160}
          value={draftAnnouncement}
          onChange={(e) => updateDraftAnnouncement(e.target.value)}
          placeholder="Contoh: Batch Intensif SKD Kedinasan 2026 Telah Dibuka!"
          className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-medium text-slate-900 focus:border-[#072c4d] focus:bg-white focus:outline-none"
        />
        <p className="mt-1 text-[11px] text-slate-500">
          Otomatis tampil pada bilah biru muda di atas navbar transparan saat pengunjung membuka halaman depan.
        </p>
      </div>

      {showHeroTextControls && (
        <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5">
          <div>
            <p className="text-xs font-extrabold text-slate-800">
              Judul &amp; Subjudul Hero Section
            </p>
            <p className="text-[11px] text-slate-500">
              Sesuaikan 3 baris judul utama Hero beserta kata sorotan berwarna biru muda.
            </p>
          </div>

          <div>
            <label
              htmlFor="hero-line-1"
              className="mb-1 block text-[11px] font-bold text-slate-700"
            >
              Baris 1 (Otomatis diikuti garis &mdash;)
            </label>
            <input
              id="hero-line-1"
              type="text"
              maxLength={40}
              value={heroTextDraft.line1}
              onChange={(e) => updateHeroTextField("line1", e.target.value)}
              placeholder={DEFAULT_HERO_TEXT.line1}
              className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold uppercase text-slate-900 focus:border-[#072c4d] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="hero-line-2-prefix"
                className="mb-1 block text-[11px] font-bold text-slate-700"
              >
                Baris 2 — Awal (Putih)
              </label>
              <input
                id="hero-line-2-prefix"
                type="text"
                maxLength={40}
                value={heroTextDraft.line2Prefix}
                onChange={(e) =>
                  updateHeroTextField("line2Prefix", e.target.value)
                }
                placeholder={DEFAULT_HERO_TEXT.line2Prefix}
                className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold uppercase text-slate-900 focus:border-[#072c4d] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="hero-line-2-highlight"
                className="mb-1 block text-[11px] font-bold text-sky-700"
              >
                Baris 2 — Sorotan (Biru Muda)
              </label>
              <input
                id="hero-line-2-highlight"
                type="text"
                maxLength={40}
                value={heroTextDraft.line2Highlight}
                onChange={(e) =>
                  updateHeroTextField("line2Highlight", e.target.value)
                }
                placeholder={DEFAULT_HERO_TEXT.line2Highlight}
                className="h-9 w-full rounded-xl border border-sky-200 bg-white px-3 text-xs font-bold uppercase text-sky-700 focus:border-[#072c4d] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="hero-line-3"
              className="mb-1 block text-[11px] font-bold text-slate-700"
            >
              Baris 3
            </label>
            <input
              id="hero-line-3"
              type="text"
              maxLength={50}
              value={heroTextDraft.line3}
              onChange={(e) => updateHeroTextField("line3", e.target.value)}
              placeholder={DEFAULT_HERO_TEXT.line3}
              className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold uppercase text-slate-900 focus:border-[#072c4d] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="hero-subtitle-text"
              className="mb-1 block text-[11px] font-bold text-slate-700"
            >
              Deskripsi / Subjudul di Bawah Judul
            </label>
            <textarea
              id="hero-subtitle-text"
              rows={2}
              maxLength={280}
              value={heroTextDraft.subtitle}
              onChange={(e) => updateHeroTextField("subtitle", e.target.value)}
              placeholder={DEFAULT_HERO_TEXT.subtitle}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-[#072c4d] focus:outline-none"
            />
          </div>
        </div>
      )}

      {showStatsControls && (
        <div className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5">
          <div className="mb-2.5">
            <p className="text-xs font-extrabold text-slate-800">
              Angka Statistik Platform (Opsional)
            </p>
            <p className="text-[11px] text-slate-500">
              Kosongkan kolom agar otomatis memakai jumlah asli real-time dari database.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="stat-override-modules"
                className="mb-1 block text-[11px] font-bold text-slate-700"
              >
                Modul Materi
              </label>
              <input
                id="stat-override-modules"
                type="number"
                min={0}
                value={statsDraft.modulesCount}
                onChange={(e) =>
                  setStatsDraft((s) => ({ ...s, modulesCount: e.target.value }))
                }
                placeholder="Otomatis DB"
                className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 focus:border-[#072c4d] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="stat-override-tryouts"
                className="mb-1 block text-[11px] font-bold text-slate-700"
              >
                Paket Tryout CAT
              </label>
              <input
                id="stat-override-tryouts"
                type="number"
                min={0}
                value={statsDraft.tryoutsCount}
                onChange={(e) =>
                  setStatsDraft((s) => ({ ...s, tryoutsCount: e.target.value }))
                }
                placeholder="Otomatis DB"
                className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 focus:border-[#072c4d] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="stat-override-questions"
                className="mb-1 block text-[11px] font-bold text-slate-700"
              >
                Bank Soal
              </label>
              <input
                id="stat-override-questions"
                type="number"
                min={0}
                value={statsDraft.questionsCount}
                onChange={(e) =>
                  setStatsDraft((s) => ({
                    ...s,
                    questionsCount: e.target.value,
                  }))
                }
                placeholder="Otomatis DB"
                className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 focus:border-[#072c4d] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="stat-override-participants"
                className="mb-1 block text-[11px] font-bold text-slate-700"
              >
                Peserta Terdaftar
              </label>
              <input
                id="stat-override-participants"
                type="number"
                min={0}
                value={statsDraft.participantsCount}
                onChange={(e) =>
                  setStatsDraft((s) => ({
                    ...s,
                    participantsCount: e.target.value,
                  }))
                }
                placeholder="Otomatis DB"
                className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 focus:border-[#072c4d] focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
        <button
          type="button"
          disabled={saving || uploading}
          onClick={handleResetDefault}
          className="h-10 cursor-pointer rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Reset Bawaan
        </button>

        <div className="flex items-center gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="h-10 cursor-pointer rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>
          )}
          <button
            type="button"
            disabled={saving || uploading}
            onClick={handleSave}
            className="h-10 cursor-pointer rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-5 text-xs font-extrabold text-[#04182b] shadow-sm transition hover:brightness-105 disabled:opacity-50"
          >
            {saving ? "Menyimpan..." : "Simpan Pengaturan"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function LandingSettingsModal({
  initialImageUrl,
  initialAnnouncementText,
  onClose,
  onSaved,
}: {
  initialImageUrl: string;
  initialAnnouncementText: string;
  onClose: () => void;
  onSaved?: (next: { imageUrl: string; announcementText: string }) => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kelola Landing Page"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/70 p-4 text-slate-900 backdrop-blur-xs"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
              Kelola Hero &amp; Notifikasi Landing Page
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Atur gambar Hero sisi kanan dan teks notifikasi atas halaman depan
              (/).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700 hover:bg-slate-200"
          >
            ✕
          </button>
        </div>

        <div className="mt-4">
          <LandingSettingsForm
            initialImageUrl={initialImageUrl}
            initialAnnouncementText={initialAnnouncementText}
            onCancel={onClose}
            onSaved={(next) => {
              onSaved?.(next);
              onClose();
            }}
          />
        </div>
      </div>
    </div>
  );
}

export function LandingHeroEditor({
  currentImageUrl,
  currentAnnouncementText = DEFAULT_ANNOUNCEMENT_TEXT,
  onUpdatedImage,
}: {
  currentImageUrl: string;
  currentAnnouncementText?: string;
  onUpdatedImage: (nextUrl: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-[#04182b]/85 px-4 text-xs font-extrabold text-white shadow-lg backdrop-blur-md transition hover:border-[#D7AE46] hover:bg-[#D7AE46] hover:text-[#04182b]"
      >
        <svg
          className="h-3.5 w-3.5 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
        <span>Ganti Gambar Hero</span>
      </button>

      {open && (
        <LandingSettingsModal
          initialImageUrl={currentImageUrl}
          initialAnnouncementText={currentAnnouncementText}
          onClose={() => setOpen(false)}
          onSaved={(next) => onUpdatedImage(next.imageUrl)}
        />
      )}
    </>
  );
}
