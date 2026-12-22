"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ConfirmActionModal } from "@/components/confirm-action-modal";
import { ParticipantLeaderboardModal } from "@/components/leaderboard/participant-leaderboard-view";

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
  hasFinishedAttempt?: boolean;
  lastScore?: number | null;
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
  const router = useRouter();
  const twoTryouts = tryouts.slice(0, 2);
  const [leaderboardTryout, setLeaderboardTryout] =
    useState<TryoutCardItem | null>(null);
  const [lockedReviewTryout, setLockedReviewTryout] =
    useState<TryoutCardItem | null>(null);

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
          {twoTryouts.map((to, idx) => (
            <article
              key={to.id}
              className="relative flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div>
                {/* Cover Biru + Pita Lipat 3D di Kiri Atas + Gambar Menyatu Ala Hero Banner */}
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

                  <div
                    className={`relative flex h-full flex-col justify-between overflow-hidden rounded-t-2xl p-4 text-white ${CARD_GRADIENTS[(to.themeIdx ?? idx) % 3]}`}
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

                    <div className="relative z-10 flex justify-end gap-1.5">
                      <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                        {to.durationMinutes} Menit
                      </span>
                      <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                        {to.freeQuestionLimit > 0
                          ? `Gratis Soal 1–${to.freeQuestionLimit}`
                          : "Premium"}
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
                    <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                      Gratis s/d Soal {to.freeQuestionLimit}
                    </span>
                  </div>

                  <h3 className="line-clamp-1 text-xs leading-relaxed font-extrabold text-slate-900">
                    {to.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                    {to.description}
                  </p>

                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#072c4d] text-[10px] font-bold text-white uppercase"
                      >
                        {(to.authorName || "Tim Mentor Alumni")
                          .trim()
                          .charAt(0)
                          .toUpperCase()}
                      </span>
                      <span className="truncate text-[11px] font-bold text-slate-700">
                        {to.authorName || "Tim Mentor Alumni"}
                      </span>
                    </div>

                    {!isAdmin && to.hasFinishedAttempt && (
                      <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                        Skor: {to.lastScore ?? 0}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Footer Kartu: Tombol Peringkat + Pembahasan + Mulai */}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-100 bg-slate-50/60 px-3.5 py-2.5">
                {!isAdmin ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLeaderboardTryout(to)}
                      aria-label={`Lihat peringkat ${to.title}`}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#0c4f82]/30 bg-white px-2.5 py-1.5 text-[11px] font-extrabold text-[#072c4d] shadow-2xs transition hover:border-[#0c4f82] hover:bg-sky-50"
                    >
                      <svg
                        aria-hidden="true"
                        className="h-3.5 w-3.5 shrink-0 text-[#D7AE46]"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M8 21h8" />
                        <path d="M12 17v4" />
                        <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
                        <path d="M17 5h3a2 2 0 0 1 0 4h-3" />
                        <path d="M7 5H4a2 2 0 0 0 0 4h3" />
                      </svg>
                      <span>Peringkat</span>
                    </button>

                    {to.hasFinishedAttempt && to.slug ? (
                      <Link
                        href={`/dashboard/tryouts/${to.slug}?view=pembahasan`}
                        aria-label={`Buka pembahasan soal ${to.title}`}
                        className="inline-flex items-center gap-1 rounded-full border border-emerald-300/80 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-extrabold text-emerald-800 shadow-2xs transition hover:bg-emerald-100"
                      >
                        <svg
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 text-emerald-700"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                        </svg>
                        <span>Pembahasan</span>
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setLockedReviewTryout(to)}
                        aria-label={`Pembahasan ${to.title} belum terbuka`}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-500 shadow-2xs transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-700"
                      >
                        <svg
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 text-slate-400"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <rect x="3" y="11" width="18" height="11" rx="2" />
                          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                        <span>Pembahasan</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <span />
                )}

                <Link
                  href={
                    to.slug
                      ? `/dashboard/tryouts/${to.slug}`
                      : "/dashboard/tryouts"
                  }
                  className="rounded-full bg-[#0c4f82] px-3.5 py-1.5 text-[11px] font-bold text-white shadow-xs transition hover:bg-[#072c4d]"
                >
                  {isAdmin ? "Kelola Soal" : "Mulai Tryout"}
                </Link>
              </div>
            </article>
          ))}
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

      {!isAdmin && (
        <>
          <ParticipantLeaderboardModal
            open={Boolean(leaderboardTryout)}
            tryoutId={leaderboardTryout?.id ?? null}
            tryoutSlug={leaderboardTryout?.slug}
            tryoutTitle={leaderboardTryout?.title}
            onClose={() => setLeaderboardTryout(null)}
          />

          <ConfirmActionModal
            open={Boolean(lockedReviewTryout)}
            title="Pembahasan Belum Terbuka"
            description={
              lockedReviewTryout ? (
                <span>
                  Anda belum memiliki hasil pengerjaan pada paket{" "}
                  <strong>{lockedReviewTryout.title}</strong>. Selesaikan dan
                  kumpulkan simulasi tryout ini minimal 1 kali terlebih dahulu
                  untuk membuka kunci jawaban &amp; pembahasan lengkapnya.
                </span>
              ) : null
            }
            confirmLabel="Mulai Tryout Sekarang"
            cancelLabel="Tutup"
            variant="primary"
            onCancel={() => setLockedReviewTryout(null)}
            onConfirm={() => {
              const targetSlug = lockedReviewTryout?.slug;
              setLockedReviewTryout(null);
              if (targetSlug) {
                router.push(`/dashboard/tryouts/${targetSlug}`);
              }
            }}
          />
        </>
      )}
    </section>
  );
}
