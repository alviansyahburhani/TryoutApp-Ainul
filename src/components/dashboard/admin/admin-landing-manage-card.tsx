"use client";

import { useState } from "react";
import Link from "next/link";
import type { LandingHeroConfigData } from "@/app/actions/landing-actions";
import { LandingSettingsModal } from "@/components/landing/landing-hero-editor";

export function AdminLandingManageCard({
  config,
}: {
  config: LandingHeroConfigData;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [current, setCurrent] = useState(config);

  return (
    <>
      <section
        aria-label="Kelola tampilan Landing Page"
        className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
              Kelola Landing Page (/)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Atur foto Hero &amp; notifikasi atas halaman depan publik
            </p>
          </div>
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-extrabold text-[#072c4d] transition hover:border-[#072c4d] hover:bg-sky-50"
          >
            Buka (/)
          </Link>
        </div>

        <div className="mt-4 space-y-3">
          {/* Preview Mini Hero Halaman Depan */}
          <div className="relative h-32 overflow-hidden rounded-2xl border border-slate-200 bg-[linear-gradient(125deg,#04182b_0%,#072c4d_52%,#0c4f82_100%)]">
            {current.imageUrl.trim() && (
              <img
                src={current.imageUrl}
                alt="Gambar Hero Landing Page saat ini"
                className="h-full w-full object-cover object-top opacity-85"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#04182b]/90 via-[#04182b]/25 to-transparent" />
            <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2">
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                {current.imageUrl.trim()
                  ? "Gambar Terpasang"
                  : "Biru Polos"}
              </span>
              <span className="rounded-full bg-[#38bdf8] px-2.5 py-0.5 text-[10px] font-black text-[#04182b]">
                Hero Aktif
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 px-3.5 py-2.5 text-xs">
            <p className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
              Teks Notifikasi Puncak
            </p>
            <p className="mt-0.5 line-clamp-2 font-bold text-slate-800">
              {current.announcementText}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#072c4d] px-4 text-xs font-extrabold text-white shadow-2xs transition hover:bg-[#04182b]"
            >
              <svg
                className="h-4 w-4 shrink-0"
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
              <span>Edit Cepat</span>
            </button>

            <Link
              href="/dashboard/landing"
              className="flex h-10 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-extrabold text-[#072c4d] transition hover:border-[#072c4d] hover:bg-sky-50"
            >
              Buka Studio
            </Link>
          </div>
        </div>
      </section>

      {modalOpen && (
        <LandingSettingsModal
          initialImageUrl={current.imageUrl}
          initialAnnouncementText={current.announcementText}
          onClose={() => setModalOpen(false)}
          onSaved={(next) =>
            setCurrent((prev) => ({
              ...prev,
              imageUrl: next.imageUrl,
              announcementText: next.announcementText,
              isCustomImage: Boolean(next.imageUrl.trim()),
              isCustomAnnouncement: true,
            }))
          }
        />
      )}
    </>
  );
}
