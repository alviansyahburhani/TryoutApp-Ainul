"use client";

import { useState } from "react";
import Link from "next/link";
import {
  FreeTryoutRequirementsModal,
  type FreeTryoutClaimInfo,
} from "@/components/tryouts/free-tryout-requirements-modal";

export type TryoutCardItem = {
  id: string;
  slug?: string;
  title: string;
  category: string;
  authorName?: string;
  description: string;
  coverUrl?: string | null;
  questionCount: number;
  durationMinutes: number;
  freeQuestionLimit: number;
  themeIdx: number;
  freePlanId?: string | null;
  freeAccessStatus?: "AVAILABLE" | "WAITING" | "ACTIVE" | "PRO" | null;
  freeAccessEndsAtLabel?: string | null;
  freeClaimInfo?: FreeTryoutClaimInfo | null;
};

const CARD_GRADIENTS = [
  "bg-[linear-gradient(135deg,#04182b_0%,#072c4d_55%,#0c4f82_100%)]",
  "bg-[linear-gradient(135deg,#072c4d_0%,#0f5c9c_60%,#167ac6_100%)]",
  "bg-[linear-gradient(135deg,#06233d_0%,#0b4373_55%,#1268ad_100%)]",
];

const HERO_RIGHT_MASK_STYLE = {
  WebkitMaskImage:
    "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.2) 25%, rgba(0,0,0,0.8) 60%, black 90%)",
  maskImage:
    "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.2) 25%, rgba(0,0,0,0.8) 60%, black 90%)",
} as const;

export function TryoutCardsSection({
  tryouts,
  isAdmin,
}: {
  tryouts: TryoutCardItem[];
  isPremium?: boolean;
  isAdmin: boolean;
}) {
  const [requirementsModalTryout, setRequirementsModalTryout] =
    useState<TryoutCardItem | null>(null);
  const twoTryouts = tryouts.slice(0, 2);

  return (
    <section aria-labelledby="popular-tryouts-heading">
      <div className="flex items-center justify-between">
        <h2
          id="popular-tryouts-heading"
          className="text-base font-extrabold text-slate-900"
        >
          Paket Simulasi Tryout
        </h2>
        <Link
          href="/dashboard/tryouts"
          className="rounded-full border border-slate-200 bg-white px-3.5 py-1 text-xs font-bold text-[#072c4d] transition hover:bg-slate-50"
        >
          Lihat Semua
        </Link>
      </div>

      {twoTryouts.length > 0 ? (
        <div className="mt-3.5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {twoTryouts.map((to, idx) => {
            const isFreeProgram = Boolean(to.freePlanId);

            return (
            <article
              key={to.id}
              className="relative flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div>
                {/* Cover + Pita Lipat 3D di Kiri Atas + Pita FREE ACCESS di Kanan Atas */}
                <div className="relative h-34">
                  <div className="absolute top-3.5 -left-2 z-20 select-none">
                    <div className="flex items-center rounded-r-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-3.5 py-1 text-[11px] font-extrabold tracking-wide text-[#04182b] shadow-[0_4px_10px_rgba(215,174,70,0.4)]">
                      <span>{to.category}</span>
                    </div>
                    <span
                      aria-hidden="true"
                      className="block h-0 w-0 border-t-[7px] border-t-[#7A5915] border-l-[8px] border-l-transparent"
                    />
                  </div>

                  {isFreeProgram && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 right-0 z-20 h-24 w-24 overflow-hidden rounded-tr-2xl"
                    >
                      <div className="absolute top-[19px] -right-[40px] w-[144px] rotate-45 bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] py-1 text-center text-[8.5px] font-black tracking-[0.12em] text-[#04182b] uppercase shadow-md">
                        FREE ACCESS
                      </div>
                    </div>
                  )}

                  <div
                    className={`relative flex h-full flex-col justify-between overflow-hidden rounded-t-2xl p-4 text-white ${
                      CARD_GRADIENTS[(to.themeIdx ?? idx) % 3]
                    }`}
                  >
                    {to.coverUrl && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 right-0 w-[72%]"
                      >
                        <img
                          src={to.coverUrl}
                          alt=""
                          style={HERO_RIGHT_MASK_STYLE}
                          className="h-full w-full object-cover object-center opacity-85"
                        />
                      </div>
                    )}

                    <div
                      className={`relative z-10 flex justify-end gap-1.5 ${
                        isFreeProgram ? "pr-12" : ""
                      }`}
                    >
                      <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                        {to.durationMinutes} Menit
                      </span>
                    </div>

                    <p className="relative z-10 mt-auto line-clamp-2 max-w-[78%] pt-3 text-xs leading-snug font-extrabold text-white drop-shadow-2xs">
                      {to.title}
                    </p>
                  </div>
                </div>

                {/* Konten Teks & Info Jumlah Soal */}
                <div className="p-4 pb-2">
                  <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-[#072c4d]">
                      {to.questionCount} Soal CAT
                    </span>
                    {!isFreeProgram && (
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                        {to.freeQuestionLimit > 0
                          ? `Gratis s/d Soal ${to.freeQuestionLimit}`
                          : "Khusus Member Pro"}
                      </span>
                    )}
                  </div>

                  <h3 className="line-clamp-1 text-xs leading-relaxed font-extrabold text-slate-900">
                    {to.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                    {to.description}
                  </p>
                </div>
              </div>

              {/* Footer Kartu: Pembuat Tryout & Tombol Mulai */}
              <div className="mt-2 flex items-center justify-between border-t border-slate-100 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#072c4d] text-[11px] font-bold text-white uppercase"
                  >
                    {(to.authorName || "Tim Mentor Alumni")
                      .trim()
                      .charAt(0)
                      .toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-bold text-slate-800">
                      {to.authorName || "Tim Mentor Alumni"}
                    </p>
                  </div>
                </div>

                {!isAdmin &&
                to.freeClaimInfo &&
                (to.freeAccessStatus === "AVAILABLE" ||
                  to.freeAccessStatus === "WAITING") ? (
                  <button
                    type="button"
                    onClick={() => setRequirementsModalTryout(to)}
                    className="shrink-0 cursor-pointer rounded-full bg-[#0c4f82] px-4 py-1.5 text-[11px] font-bold text-white shadow-xs transition hover:bg-[#072c4d]"
                  >
                    Mulai Tryout
                  </button>
                ) : (
                  <Link
                    href={
                      to.slug
                        ? `/dashboard/tryouts/${to.slug}`
                        : "/dashboard/tryouts"
                    }
                    className="shrink-0 rounded-full bg-[#0c4f82] px-4 py-1.5 text-[11px] font-bold text-white shadow-xs transition hover:bg-[#072c4d]"
                  >
                    {isAdmin ? "Kelola Soal" : "Mulai Tryout"}
                  </Link>
                )}
              </div>
            </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-3.5 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <p className="text-sm font-extrabold text-slate-900">
            Belum Ada Paket Simulasi Tryout
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-600">
            {isAdmin
              ? "Buka menu Simulasi Tryout untuk membuat paket tryout CAT pertama Anda."
              : "Admin sedang menyiapkan paket simulasi tryout terbaru. Silakan cek kembali nanti."}
          </p>
        </div>
      )}
      {requirementsModalTryout && requirementsModalTryout.freeClaimInfo && (
        <FreeTryoutRequirementsModal
          key={`${requirementsModalTryout.id}-${requirementsModalTryout.freeClaimInfo.planId}`}
          tryoutTitle={requirementsModalTryout.title}
          claimInfo={requirementsModalTryout.freeClaimInfo}
          isAdminPreview={isAdmin}
          onClose={() => setRequirementsModalTryout(null)}
        />
      )}
    </section>
  );
}
