"use client";

import { useState } from "react";
import Link from "next/link";
import type { LandingHeroConfigData } from "@/app/actions/landing-actions";
import { LandingHeroImage } from "@/components/landing/landing-hero-image";
import { LandingSettingsForm } from "@/components/landing/landing-hero-editor";
import {
  DEFAULT_ANNOUNCEMENT_TEXT,
  DEFAULT_HERO_TEXT,
  isCustomHeroTextConfig,
  sanitizeHeroLine1,
} from "@/lib/landing-defaults";

export function AdminLandingPageClient({
  initialConfig,
}: {
  initialConfig: LandingHeroConfigData;
}) {
  const [savedConfig, setSavedConfig] = useState(initialConfig);
  const [draft, setDraft] = useState({
    imageUrl: initialConfig.imageUrl,
    announcementText: initialConfig.announcementText,
    heroText: initialConfig.heroText,
  });

  return (
    <div className="space-y-6">
      {/* Header Halaman Kelola Landing Page */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/90 bg-white px-5 py-4 shadow-xs sm:px-6 sm:py-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-black tracking-tight text-slate-900 sm:text-xl">
              Kelola Landing Page
            </h1>
            <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-extrabold text-[#072c4d]">
              {savedConfig.isCustomImage
                ? "Gambar Terpasang"
                : "Biru Polos (Tanpa Gambar)"}
            </span>
            <span className="rounded-full bg-[#F3D77D]/30 px-2.5 py-0.5 text-[11px] font-extrabold text-[#8A6418]">
              {savedConfig.isCustomAnnouncement
                ? "Notifikasi Kustom"
                : "Notifikasi Bawaan"}
            </span>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
              {savedConfig.isCustomHeroText ? "Judul Kustom" : "Judul Bawaan"}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Atur judul utama Hero, gambar sisi kanan, dan teks bilah notifikasi
            atas halaman depan publik (<code className="font-bold text-[#072c4d]">/</code>).
          </p>
        </div>

        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-2xl bg-[#072c4d] px-4 text-xs font-extrabold text-white shadow-2xs transition hover:bg-[#04182b]"
        >
          <span>Lihat Halaman Depan (/)</span>
        </Link>
      </section>

      {/* Grid Utama: Pratinjau Langsung (7 Kolom) + Form Pengaturan (5 Kolom) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Pratinjau Langsung Hero & Bilah Notifikasi */}
        <section
          aria-label="Pratinjau tampilan Landing Page"
          className="min-w-0 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6 lg:col-span-7"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                Pratinjau Langsung (/)
              </h2>
              <p className="text-xs text-slate-500">
                Menampilkan pratinjau bilah notifikasi atas, navbar transparan,
                dan Hero Section
              </p>
            </div>
            <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-extrabold text-emerald-800">
              Live Preview
            </span>
          </div>

          {/* Frame Simulasi Browser */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#04182b] shadow-md">
            {/* Bilah Notifikasi Puncak */}
            <div className="flex items-center justify-between gap-2 bg-[#38bdf8] px-4 py-1.5 text-[10px] font-extrabold text-[#04182b] sm:text-[11px]">
              <span className="truncate">
                {draft.announcementText || savedConfig.announcementText}
              </span>
              <span className="shrink-0 opacity-75">✕</span>
            </div>

            {/* Area Hero + Overlay Navbar Transparan */}
            <div className="relative min-h-[340px] overflow-hidden bg-[linear-gradient(125deg,#04182b_0%,#072c4d_52%,#0c4f82_100%)] text-white sm:min-h-[380px]">
              {/* Foto Kanan (Kosong = Biru Polos) */}
              {draft.imageUrl.trim() && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 w-full opacity-45 sm:w-[70%] sm:opacity-95"
                >
                  <LandingHeroImage primarySrc={draft.imageUrl} />
                </div>
              )}

              {/* Simulasi Navbar Transparan */}
              <div className="relative z-10 flex items-center justify-between border-b border-white/15 px-5 py-3">
                <div className="flex items-center gap-2">
                  <img
                    src="/logo.webp"
                    alt="ABDI Institute"
                    width={28}
                    height={28}
                    className="h-7 w-7 rounded-full object-contain"
                  />
                  <span className="text-xs font-black tracking-wider text-white">
                    ABDI
                  </span>
                </div>
                <div className="hidden items-center gap-4 text-[10px] font-bold text-sky-100/85 sm:flex">
                  <span className="text-[#38bdf8]">Beranda</span>
                  <span>Modul &amp; Tryout</span>
                  <span>Paket Pro</span>
                </div>
                <span className="rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] p-[2px]">
                  <span className="block rounded-full bg-[#072c4d] px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                    Daftar Gratis
                  </span>
                </span>
              </div>

              {/* Konten Kiri Simulasi Hero */}
              <div className="relative z-10 max-w-sm space-y-3 px-5 pt-10 pb-8 sm:px-7">
                <h3 className="text-xl leading-tight font-black uppercase sm:text-2xl">
                  {sanitizeHeroLine1(draft.heroText.line1) ||
                    DEFAULT_HERO_TEXT.line1}{" "}
                  <span className="text-sky-300/70">&mdash;</span>{" "}
                  <span className="block">
                    {draft.heroText.line2Prefix.trim()}
                    {draft.heroText.line2Prefix.trim() &&
                    draft.heroText.line2Highlight.trim()
                      ? " "
                      : ""}
                    {draft.heroText.line2Highlight.trim() && (
                      <span className="text-[#38bdf8]">
                        {draft.heroText.line2Highlight.trim()}
                      </span>
                    )}
                  </span>
                  <span className="block">
                    {draft.heroText.line3.trim() || DEFAULT_HERO_TEXT.line3}
                  </span>
                </h3>
                <p className="line-clamp-2 text-[11px] leading-relaxed text-sky-100/85">
                  {draft.heroText.subtitle.trim() || DEFAULT_HERO_TEXT.subtitle}
                </p>
                <div className="inline-flex items-center rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] p-[2.5px]">
                  <span className="rounded-full bg-[#072c4d] px-3.5 py-1 text-[11px] font-extrabold text-white">
                    Mulai Belajar Gratis
                  </span>
                  <span className="px-2 text-[11px] font-black text-[#04182b]">
                    »
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Form Pengaturan Hero & Notifikasi */}
        <section
          aria-label="Form pengaturan Hero dan Notifikasi Landing Page"
          className="min-w-0 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6 lg:col-span-5"
        >
          <div className="mb-4 border-b border-slate-100 pb-3.5">
            <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
              Pengaturan Hero &amp; Notifikasi
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Unggah foto baru atau sesuaikan teks bilah notifikasi teratas.
            </p>
          </div>

          <LandingSettingsForm
            initialImageUrl={savedConfig.imageUrl}
            initialAnnouncementText={savedConfig.announcementText}
            initialHeroText={savedConfig.heroText}
            initialStatsOverride={savedConfig.statsOverride}
            showInlinePreview={false}
            showHeroTextControls={true}
            showStatsControls={true}
            onDraftChange={(nextDraft) => setDraft(nextDraft)}
            onSaved={(next) => {
              setDraft({
                imageUrl: next.imageUrl,
                announcementText: next.announcementText,
                heroText: next.heroText,
              });
              setSavedConfig((prev) => ({
                ...prev,
                imageUrl: next.imageUrl,
                announcementText: next.announcementText,
                heroText: next.heroText,
                statsOverride: next.statsOverride ?? prev.statsOverride,
                isCustomImage: Boolean(next.imageUrl.trim()),
                isCustomAnnouncement:
                  next.announcementText !== DEFAULT_ANNOUNCEMENT_TEXT,
                isCustomHeroText: isCustomHeroTextConfig(next.heroText),
              }));
            }}
          />
        </section>
      </div>
    </div>
  );
}
