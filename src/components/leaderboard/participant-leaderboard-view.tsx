"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  getParticipantTryoutLeaderboardAction,
  type ParticipantPublicRankItem,
  type ParticipantTryoutLeaderboardView,
} from "@/app/actions/leaderboard-actions";
import { TryoutPackageDropdown } from "@/components/leaderboard/tryout-package-dropdown";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "P";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

function formatDurationCompact(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}j ${String(mins).padStart(2, "0")}m`;
  }
  return `${mins}m ${String(secs).padStart(2, "0")}d`;
}

function getSectionDotColor(sectionName: string, fallbackIndex: number): string {
  const upper = sectionName.trim().toUpperCase();
  if (upper.includes("TWK")) return "bg-sky-500";
  if (upper.includes("TIU")) return "bg-emerald-500";
  if (upper.includes("TKP")) return "bg-orange-500";
  if (upper.includes("SKD")) return "bg-violet-500";
  const extras = ["bg-rose-500", "bg-teal-500", "bg-indigo-500"];
  return extras[fallbackIndex % extras.length];
}

function CompactRankRow({ item }: { item: ParticipantPublicRankItem }) {
  return (
    <div
      className={`flex flex-col gap-2.5 rounded-2xl border px-4 py-3 transition sm:flex-row sm:items-center sm:justify-between ${
        item.isCurrentUser
          ? "border-[#0c4f82] bg-sky-50/85 ring-2 ring-[#0c4f82]/15 shadow-xs"
          : "border-slate-200/85 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.03)]"
      }`}
    >
      {/* Kiri: No. Peringkat + Avatar + Nama Peserta (Tanpa Instansi) */}
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={`inline-flex min-w-[36px] shrink-0 items-center justify-center rounded-xl px-2 py-1 text-xs font-extrabold ${
            item.isCurrentUser
              ? "bg-[#072c4d] text-[#F3D77D]"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          #{item.rank}
        </span>

        {item.userImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.userImage}
            alt={item.userName}
            className={`h-9 w-9 shrink-0 rounded-full object-cover ${
              item.isCurrentUser
                ? "ring-2 ring-[#0c4f82]"
                : "ring-1 ring-slate-200"
            }`}
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#072c4d] text-xs font-extrabold text-white"
          >
            {getInitials(item.userName)}
          </span>
        )}

        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate text-xs font-extrabold text-slate-900 sm:text-[13px]">
            {item.userName}
          </p>
          {item.isCurrentUser && (
            <span className="shrink-0 rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-2 py-0.5 text-[10px] font-extrabold text-[#04182b]">
              Anda
            </span>
          )}
        </div>
      </div>

      {/* Tengah & Kanan: Nilai Ringkas per Subtes + Durasi + Total Skor + Status PG */}
      <div className="flex flex-wrap items-center justify-between gap-3 pl-11 sm:justify-end sm:pl-0">
        {/* Nilai Ringkas per Jenis Soal & Durasi */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]">
          {item.sectionScores.map((sec, sIdx) => (
            <span
              key={sec.section}
              className="inline-flex items-center gap-1 font-bold text-slate-600"
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${getSectionDotColor(sec.section, sIdx)}`}
              />
              <span>
                {sec.section} {sec.score}
              </span>
            </span>
          ))}

          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-bold text-slate-600">
            <svg
              aria-hidden="true"
              className="h-3 w-3 text-slate-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <circle cx="12" cy="12" r="9" />
              <polyline points="12 7 12 12 15 14" />
            </svg>
            <span>{formatDurationCompact(item.durationSeconds)}</span>
          </span>
        </div>

        {/* Total Skor & Status Lulus PG */}
        <div className="flex items-center gap-2.5">
          <p className="text-sm font-extrabold text-[#072c4d]">
            {item.totalScore}
            <span className="ml-0.5 text-[10px] font-semibold text-slate-400">
              /{item.maxPossibleScore}
            </span>
          </p>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-extrabold ${
              item.isPassed
                ? "bg-emerald-50 text-emerald-700"
                : "bg-rose-50 text-rose-600"
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${
                item.isPassed ? "bg-emerald-500" : "bg-rose-500"
              }`}
            />
            <span>{item.isPassed ? "Lulus PG" : "Belum PG"}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Panel Visual Peringkat Peserta:
 * 1) Tangga Podium Juara 1 (Emas - Tengah Tertinggi), Juara 2 (Biru - Kiri), Juara 3 (Bronze - Kanan)
 *    dengan animasi avatar & nama naik ke atas podium.
 * 2) Tabel Ringkas di bawah podium hanya untuk Peringkat #4–#5, diikuti "• • •" dan Peringkat Anda jika berada di luar 1–5.
 */
export function ParticipantLeaderboardPanel({
  tryoutId,
  tryoutSlug,
  showStartCtaIfNotAttempted = false,
  refreshKey = 0,
  headerAction,
}: {
  tryoutId: string;
  tryoutSlug?: string;
  showStartCtaIfNotAttempted?: boolean;
  refreshKey?: number | string;
  headerAction?: ReactNode;
}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState<ParticipantTryoutLeaderboardView | null>(
    null,
  );
  const [animateIn, setAnimateIn] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setAnimateIn(false);

    getParticipantTryoutLeaderboardAction(tryoutId)
      .then((res) => {
        if (cancelled) return;
        if (!res.ok || !res.data) {
          setError(res.error || "Gagal memuat papan peringkat.");
          setLoading(false);
          return;
        }
        setData(res.data);
        setLoading(false);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (!cancelled) setAnimateIn(true);
          });
        });
      })
      .catch(() => {
        if (cancelled) return;
        setError("Terjadi kesalahan jaringan saat memuat peringkat.");
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tryoutId, refreshKey]);

  if (loading) {
    return (
      <div className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-6">
        {headerAction && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-100 pb-4">
            <h3 className="text-base font-extrabold text-slate-900 sm:text-lg">
              Podium &amp; Peringkat Tryout
            </h3>
            {headerAction}
          </div>
        )}
        <div className="py-8 text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-3 border-slate-200 border-t-[#0c4f82]" />
          <p className="mt-3 text-xs font-bold text-slate-600">
            Memuat Podium &amp; Papan Peringkat...
          </p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-center text-xs font-bold text-red-800">
        {error || "Data peringkat tidak tersedia."}
      </div>
    );
  }

  const [rank1, rank2, rank3] = data.podiumTop3;

  // Urutan tampilan tangga podium dari kiri ke kanan: #2 (Kiri - Biru), #1 (Tengah - Emas), #3 (Kanan - Bronze)
  const podiumSlots = [
    {
      place: 2 as const,
      item: rank2,
      stepHeight: "h-24 sm:h-28",
      delayStair: "delay-100",
      delayAvatar: "delay-200",
      avatarSize: "h-13 w-13 sm:h-15 sm:w-15",
      avatarRing: "ring-3 ring-[#0c4f82] bg-[#072c4d] text-white",
      medalClass: "bg-[#072c4d] text-white ring-2 ring-white",
      stairClass:
        "border-t-2 border-sky-300/45 bg-[linear-gradient(180deg,#0c4f82_0%,#072c4d_58%,#04182b_100%)] text-white shadow-[0_12px_26px_-8px_rgba(12,79,130,0.48)]",
      scoreSubClass: "text-sky-200",
      pgBadgePassed: "bg-emerald-400/20 text-emerald-200",
      pgBadgeFailed: "bg-amber-400/20 text-amber-200",
    },
    {
      place: 1 as const,
      item: rank1,
      stepHeight: "h-32 sm:h-38",
      delayStair: "delay-200",
      delayAvatar: "delay-300",
      avatarSize: "h-16 w-16 sm:h-19 sm:w-19",
      avatarRing:
        "ring-4 ring-[#D7AE46] bg-[#04182b] text-[#F3D77D] shadow-[0_8px_22px_rgba(215,174,70,0.42)]",
      medalClass: "bg-[#04182b] text-[#F3D77D] ring-2 ring-[#FCE7A2]",
      stairClass:
        "border-t-2 border-[#FFFDF4] bg-[linear-gradient(180deg,#FCE7A2_0%,#DFB448_52%,#B88928_100%)] text-[#04182b] shadow-[0_14px_30px_-8px_rgba(215,174,70,0.55)]",
      scoreSubClass: "text-[#04182b]/75",
      pgBadgePassed: "bg-[#04182b]/12 text-emerald-950",
      pgBadgeFailed: "bg-[#04182b]/12 text-rose-950",
    },
    {
      place: 3 as const,
      item: rank3,
      stepHeight: "h-20 sm:h-23",
      delayStair: "delay-75",
      delayAvatar: "delay-150",
      avatarSize: "h-12 w-12 sm:h-14 sm:w-14",
      avatarRing: "ring-3 ring-[#C6834B] bg-[#3B1D08] text-[#FDE4C8]",
      medalClass: "bg-[#3B1D08] text-[#FDE4C8] ring-2 ring-white",
      stairClass:
        "border-t-2 border-[#FFF8F1] bg-[linear-gradient(180deg,#EFC8A2_0%,#C6834B_58%,#9C5F2B_100%)] text-[#2A1405] shadow-[0_10px_24px_-8px_rgba(184,115,51,0.42)]",
      scoreSubClass: "text-[#2A1405]/75",
      pgBadgePassed: "bg-white/45 text-emerald-950",
      pgBadgeFailed: "bg-white/45 text-rose-950",
    },
  ];

  const hasRowsBelowPodium =
    data.rank4To5.length > 0 ||
    Boolean(data.currentUserOutsideTop5) ||
    !data.hasCurrentUserAttempted;

  return (
    <div className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-6">
      {/* Header Ringkas Klasemen */}
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-[#04182b] uppercase">
              {data.tryout.category}
            </span>
            <span className="text-[11px] font-bold text-slate-500">
              {data.totalParticipants} Peserta Tercatat • PG{" "}
              {data.tryout.passingScore}
            </span>
          </div>
          <h3 className="mt-1 truncate text-base font-extrabold text-slate-900 sm:text-lg">
            Podium &amp; Peringkat Tryout
          </h3>
        </div>

        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </div>

      {/* ==================== PANGGUNG TANGGA PODIUM JUARA 1 - 3 ==================== */}
      {data.totalParticipants === 0 ? (
        <div className="py-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-[#B88928]">
            <svg
              className="h-7 w-7"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M8 21h8" />
              <path d="M12 17v4" />
              <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
              <path d="M17 5h3a2 2 0 0 1 0 4h-3" />
              <path d="M7 5H4a2 2 0 0 0 0 4h3" />
            </svg>
          </div>
          <p className="mt-3 text-sm font-extrabold text-slate-900">
            Podium Juara #1 Masih Kosong!
          </p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
            Belum ada peserta yang menyelesaikan paket tryout ini. Jadilah
            peserta pertama yang naik ke podium emas!
          </p>
          {showStartCtaIfNotAttempted && tryoutSlug && (
            <Link
              href={`/dashboard/tryouts/${tryoutSlug}`}
              className="mt-4 inline-flex h-9 items-center rounded-full bg-[#0c4f82] px-5 text-xs font-bold text-white shadow-xs transition hover:bg-[#072c4d]"
            >
              Mulai Tryout Sekarang
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="relative mx-auto mt-4 max-w-xl px-1 pt-3 sm:px-4">
            <div className="grid grid-cols-3 items-end gap-2 sm:gap-4">
              {podiumSlots.map((slot) => {
                const person = slot.item;
                return (
                  <div
                    key={slot.place}
                    className="flex min-w-0 flex-col items-center"
                  >
                    {/* Bagian Avatar & Nama yang Naik ke Atas Tangga Podium */}
                    <div
                      className={`mb-2.5 flex w-full flex-col items-center text-center transition-all duration-700 ease-out ${slot.delayAvatar} ${
                        animateIn
                          ? "translate-y-0 opacity-100"
                          : "translate-y-7 opacity-0"
                      }`}
                    >
                      {/* Mahkota Khusus Juara #1 */}
                      {slot.place === 1 && person && (
                        <svg
                          aria-hidden="true"
                          className="mb-1 h-5 w-5 text-[#D7AE46] drop-shadow-2xs sm:h-6 sm:w-6"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                        >
                          <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
                        </svg>
                      )}

                      {person ? (
                        <>
                          <div className="relative">
                            {person.userImage ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={person.userImage}
                                alt={person.userName}
                                className={`${slot.avatarSize} rounded-full object-cover ${slot.avatarRing}`}
                              />
                            ) : (
                              <span
                                aria-hidden="true"
                                className={`flex ${slot.avatarSize} items-center justify-center rounded-full text-xs font-extrabold sm:text-sm ${slot.avatarRing}`}
                              >
                                {getInitials(person.userName)}
                              </span>
                            )}

                            <span
                              className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full px-2 py-0.5 text-[10px] font-black leading-none shadow-2xs ${slot.medalClass}`}
                            >
                              #{slot.place}
                            </span>
                          </div>

                          <div className="mt-2.5 flex max-w-full items-center justify-center gap-1 px-1">
                            <p className="truncate text-[11px] font-extrabold text-slate-900 sm:text-xs">
                              {person.userName}
                            </p>
                            {person.isCurrentUser && (
                              <span className="shrink-0 rounded-full bg-[#072c4d] px-1.5 py-0.5 text-[9px] font-extrabold leading-none text-[#F3D77D]">
                                Anda
                              </span>
                            )}
                          </div>

                          <p className="mt-0.5 text-[10px] font-bold text-slate-500">
                            {formatDurationCompact(person.durationSeconds)}
                          </p>
                        </>
                      ) : (
                        <>
                          <div
                            className={`flex ${slot.avatarSize} items-center justify-center rounded-full border-2 border-dashed border-slate-200 bg-slate-50 text-xs font-bold text-slate-300`}
                          >
                            #{slot.place}
                          </div>
                          <p className="mt-2 text-[11px] font-bold text-slate-300">
                            Belum terisi
                          </p>
                        </>
                      )}
                    </div>

                    {/* Balok Tangga Podium (#2 Biru, #1 Emas, #3 Bronze) */}
                    <div
                      className={`flex w-full origin-bottom flex-col items-center justify-between rounded-t-2xl px-2 py-2.5 text-center transition-all duration-700 ease-out sm:px-3 sm:py-3 ${slot.stepHeight} ${slot.delayStair} ${
                        person
                          ? slot.stairClass
                          : "border-t-2 border-slate-200 bg-slate-100/80 text-slate-300"
                      } ${
                        animateIn
                          ? "scale-y-100 opacity-100"
                          : "scale-y-0 opacity-0"
                      }`}
                    >
                      <span className="text-xl leading-none font-black tracking-tight sm:text-2xl">
                        {slot.place}
                      </span>

                      {person ? (
                        <div className="space-y-1">
                          <p className="text-xs leading-none font-extrabold sm:text-sm">
                            {person.totalScore}
                            <span
                              className={`ml-0.5 text-[9.5px] font-bold ${slot.scoreSubClass}`}
                            >
                              poin
                            </span>
                          </p>
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-[9.5px] font-extrabold ${
                              person.isPassed
                                ? slot.pgBadgePassed
                                : slot.pgBadgeFailed
                            }`}
                          >
                            {person.isPassed ? "Lulus PG" : "Belum PG"}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[10px] font-bold">—</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Lantai Dasar Panggung Podium */}
            <div
              aria-hidden="true"
              className="h-2 w-full rounded-full bg-slate-200/90 shadow-inner"
            />
          </div>

          {/* ==================== TABEL RINGKAS DI BAWAH PODIUM: #4 - #5 + "..." + PERINGKAT ANDA ==================== */}
          {hasRowsBelowPodium && (
            <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
              {/* Baris Peringkat #4 dan #5 */}
              {data.rank4To5.map((item) => (
                <CompactRankRow key={item.rank} item={item} />
              ))}

              {/* Jika Peserta Berada di Luar Peringkat 1–5: Tampilkan Titik-Titik (...) lalu Baris Peringkat Anda */}
              {data.currentUserOutsideTop5 && (
                <>
                  <div
                    aria-label="Pemisah peringkat"
                    className="flex items-center justify-center gap-2 py-1"
                  >
                    <span className="h-px w-10 border-t border-dashed border-slate-300" />
                    <span className="tracking-[0.3em] text-xs font-black text-slate-400">
                      •••
                    </span>
                    <span className="h-px w-10 border-t border-dashed border-slate-300" />
                  </div>

                  <CompactRankRow item={data.currentUserOutsideTop5} />
                </>
              )}

              {/* Jika Peserta Belum Pernah Mengerjakan Paket Ini */}
              {!data.hasCurrentUserAttempted && (
                <>
                  {data.totalParticipants > 3 && (
                    <div
                      aria-hidden="true"
                      className="flex items-center justify-center gap-2 py-0.5"
                    >
                      <span className="h-px w-8 border-t border-dashed border-slate-200" />
                      <span className="tracking-[0.3em] text-[11px] font-black text-slate-300">
                        •••
                      </span>
                      <span className="h-px w-8 border-t border-dashed border-slate-200" />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 px-4 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex min-w-[36px] items-center justify-center rounded-xl bg-slate-200/80 px-2 py-1 text-xs font-extrabold text-slate-500">
                        #—
                      </span>
                      <p className="text-xs font-bold text-slate-600">
                        Anda belum tercatat di papan peringkat tryout ini.
                      </p>
                    </div>

                    {showStartCtaIfNotAttempted && tryoutSlug && (
                      <Link
                        href={`/dashboard/tryouts/${tryoutSlug}`}
                        className="rounded-full bg-[#0c4f82] px-3.5 py-1.5 text-[11px] font-bold text-white shadow-2xs transition hover:bg-[#072c4d]"
                      >
                        Mulai Tryout
                      </Link>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/**
 * Modal Peringkat Peserta (Dipanggil dari tombol "Peringkat" di Card Tryout).
 */
export function ParticipantLeaderboardModal({
  open,
  tryoutId,
  tryoutSlug,
  tryoutTitle,
  onClose,
}: {
  open: boolean;
  tryoutId: string | null;
  tryoutSlug?: string;
  tryoutTitle?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open || !tryoutId) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        tryoutTitle ? `Peringkat ${tryoutTitle}` : "Podium & Peringkat Tryout"
      }
      onClick={onClose}
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-[#f8fafc] p-3 shadow-2xl sm:p-4"
      >
        <div className="mb-2.5 flex items-center justify-between px-2 pt-1">
          <p className="truncate pr-3 text-xs font-extrabold text-slate-700 sm:text-sm">
            {tryoutTitle || "Peringkat Simulasi Tryout"}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal peringkat"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-200/80 text-xs font-extrabold text-slate-700 transition hover:bg-slate-300"
          >
            ✕
          </button>
        </div>

        <ParticipantLeaderboardPanel
          tryoutId={tryoutId}
          tryoutSlug={tryoutSlug}
          showStartCtaIfNotAttempted
        />
      </div>
    </div>
  );
}

export type DashboardLeaderboardTryoutOption = {
  id: string;
  slug: string;
  title: string;
  category: string;
  hasAttempted: boolean;
};

/**
 * Widget Podium & Update Peringkat Live di Beranda Dashboard Peserta (tepat di bawah Hero Banner).
 * Default otomatis memilih paket tryout terakhir yang dikerjakan peserta agar peserta langsung melihat
 * update posisi peringkat miliknya.
 */
export function DashboardParticipantLeaderboardSection({
  tryoutOptions,
  defaultTryoutId,
}: {
  tryoutOptions: DashboardLeaderboardTryoutOption[];
  defaultTryoutId: string;
}) {
  const [selectedId, setSelectedId] = useState(defaultTryoutId);
  const [refreshTick, setRefreshTick] = useState(0);

  if (tryoutOptions.length === 0) return null;

  const activeOption =
    tryoutOptions.find((t) => t.id === selectedId) ?? tryoutOptions[0];

  const selectorControls = (
    <div className="flex items-center gap-1.5">
      <TryoutPackageDropdown
        selectedId={activeOption.id}
        onSelect={setSelectedId}
        items={tryoutOptions.map((opt) => ({
          id: opt.id,
          title: opt.title,
          category: opt.category,
          subtitle: opt.hasAttempted ? "Sudah dikerjakan" : "Belum dikerjakan",
          statusDotColor: opt.hasAttempted ? "bg-emerald-500" : "bg-slate-300",
        }))}
      />

      <button
        type="button"
        onClick={() => setRefreshTick((n) => n + 1)}
        title="Perbarui posisi peringkat terbaru"
        aria-label="Perbarui posisi peringkat terbaru"
        className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-2xl border border-slate-200/90 bg-white text-slate-600 shadow-2xs transition hover:border-[#0c4f82] hover:bg-sky-50 hover:text-[#072c4d]"
      >
        <svg
          aria-hidden="true"
          className="h-3.5 w-3.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
      </button>
    </div>
  );

  return (
    <section aria-label="Update peringkat tryout Anda">
      <ParticipantLeaderboardPanel
        tryoutId={activeOption.id}
        tryoutSlug={activeOption.slug}
        showStartCtaIfNotAttempted
        refreshKey={refreshTick}
        headerAction={selectorControls}
      />
    </section>
  );
}
