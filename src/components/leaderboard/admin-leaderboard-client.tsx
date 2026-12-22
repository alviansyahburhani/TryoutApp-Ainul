"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLoadingOverlay } from "@/components/brand-loading-overlay";
import { ConfirmActionModal } from "@/components/confirm-action-modal";
import { MathText } from "@/components/tryouts/math-text";
import {
  resetAllTryoutLeaderboardAction,
  resetUserTryoutLeaderboardAction,
} from "@/app/actions/leaderboard-actions";
import type {
  LeaderboardParticipantRow,
  TryoutLeaderboardOption,
  TryoutLeaderboardPayload,
} from "@/lib/leaderboard-data";

type StatusTab = "ALL" | "PASSED" | "FAILED";
type SortField = "rank" | "duration" | "score";
type SortDir = "asc" | "desc";

type SectionPalette = {
  bar: string;
  barActive: string;
  dot: string;
  dotActive: string;
  badgeBg: string;
};

const NAMED_SECTION_PALETTES: Record<string, SectionPalette> = {
  TWK: {
    bar: "bg-sky-500",
    barActive: "bg-sky-300",
    dot: "bg-sky-500",
    dotActive: "bg-sky-300",
    badgeBg: "bg-sky-50 text-sky-800 border-sky-200",
  },
  TIU: {
    bar: "bg-emerald-500",
    barActive: "bg-emerald-300",
    dot: "bg-emerald-500",
    dotActive: "bg-emerald-300",
    badgeBg: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  TKP: {
    bar: "bg-orange-500",
    barActive: "bg-amber-300",
    dot: "bg-orange-500",
    dotActive: "bg-amber-300",
    badgeBg: "bg-orange-50 text-orange-900 border-orange-200",
  },
  SKD: {
    bar: "bg-violet-500",
    barActive: "bg-violet-300",
    dot: "bg-violet-500",
    dotActive: "bg-violet-300",
    badgeBg: "bg-violet-50 text-violet-800 border-violet-200",
  },
};

const EXTRA_SECTION_PALETTES: SectionPalette[] = [
  {
    bar: "bg-rose-500",
    barActive: "bg-rose-300",
    dot: "bg-rose-500",
    dotActive: "bg-rose-300",
    badgeBg: "bg-rose-50 text-rose-800 border-rose-200",
  },
  {
    bar: "bg-teal-500",
    barActive: "bg-teal-300",
    dot: "bg-teal-500",
    dotActive: "bg-teal-300",
    badgeBg: "bg-teal-50 text-teal-800 border-teal-200",
  },
  {
    bar: "bg-indigo-500",
    barActive: "bg-indigo-300",
    dot: "bg-indigo-500",
    dotActive: "bg-indigo-300",
    badgeBg: "bg-indigo-50 text-indigo-800 border-indigo-200",
  },
];

function resolveSectionPalette(
  sectionName: string,
  fallbackIndex: number,
): SectionPalette {
  const upper = sectionName.trim().toUpperCase();
  if (NAMED_SECTION_PALETTES[upper]) {
    return NAMED_SECTION_PALETTES[upper];
  }
  if (upper.includes("TWK")) return NAMED_SECTION_PALETTES.TWK;
  if (upper.includes("TIU")) return NAMED_SECTION_PALETTES.TIU;
  if (upper.includes("TKP")) return NAMED_SECTION_PALETTES.TKP;
  if (upper.includes("SKD")) return NAMED_SECTION_PALETTES.SKD;
  return EXTRA_SECTION_PALETTES[fallbackIndex % EXTRA_SECTION_PALETTES.length];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "P";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

function formatDurationId(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;

  if (hrs > 0) {
    return `${hrs}j ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}d`;
  }
  return `${mins}m ${String(secs).padStart(2, "0")}d`;
}

function formatShortDateId(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

function formatDateTimeId(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function padTwo(n: number): string {
  return String(n).padStart(2, "0");
}

function downloadLeaderboardCsv(
  leaderboard: TryoutLeaderboardPayload,
  targetRows: LeaderboardParticipantRow[],
  statusTab: StatusTab,
) {
  const escapeCsv = (val: string | number | null | undefined) => {
    let s = String(val ?? "").replace(/"/g, '""');
    // Mitigasi CSV Formula Injection saat dibuka di Excel / WPS / LibreOffice
    if (/^[=+\-@\t\r]/.test(s)) {
      s = `'${s}`;
    }
    return `"${s}"`;
  };

  const formatWhatsappForCsv = (rawWa: string | null | undefined) => {
    if (!rawWa) return `"-"`;
    const digits = rawWa.replace(/\D/g, "");
    if (!digits) return `"-"`;
    if (digits.startsWith("62") && digits.length >= 10) {
      const local = digits.slice(2);
      const p1 = local.slice(0, 3);
      const p2 = local.slice(3, 7);
      const p3 = local.slice(7);
      const formatted = `+62 ${[p1, p2, p3].filter(Boolean).join("-")}`;
      return `"${formatted}"`;
    }
    return `"\t+${digits}"`;
  };

  const sectionHeaders = leaderboard.sections.map(
    (sec) => `Skor ${sec.section} (Maks ${sec.maxScore})`,
  );

  const headers = [
    "Peringkat",
    "Nama Peserta",
    "Instansi",
    "Email",
    "WhatsApp",
    ...sectionHeaders,
    "Total Skor",
    "Skor Maksimal",
    "Passing Grade",
    "Status Kelulusan",
    "Jawaban Benar",
    "Jawaban Kurang Tepat",
    "Tidak Dijawab",
    "Waktu Pengerjaan",
    "Durasi (Detik)",
    "Waktu Selesai",
  ];

  const lines = [
    "sep=,",
    headers.map((h) => escapeCsv(h)).join(","),
    ...targetRows.map((row) => {
      const sectionScoreMap = new Map(
        row.sectionScores.map((s) => [s.section, s.score]),
      );
      const dynamicSectionValues = leaderboard.sections.map(
        (sec) => sectionScoreMap.get(sec.section) ?? 0,
      );

      return [
        `"#${row.rank}"`,
        escapeCsv(row.userName),
        escapeCsv(row.institution || "-"),
        escapeCsv(row.userEmail),
        formatWhatsappForCsv(row.userWhatsapp),
        ...dynamicSectionValues,
        row.totalScore,
        row.maxPossibleScore,
        row.passingScore,
        escapeCsv(row.isPassed ? "Lulus PG" : "Belum Lulus PG"),
        row.correctCount,
        row.wrongCount,
        row.emptyCount,
        escapeCsv(formatDurationId(row.durationSeconds)),
        row.durationSeconds,
        escapeCsv(formatDateTimeId(row.finishedAtIso)),
      ].join(",");
    }),
  ];

  const blob = new Blob(["\uFEFF" + lines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const tabSuffix =
    statusTab === "PASSED"
      ? "lulus-pg"
      : statusTab === "FAILED"
        ? "belum-lulus"
        : "semua";
  link.href = url;
  link.download = `peringkat-${leaderboard.tryout.slug}-${tabSuffix}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function getRankRowTheme(rank: number, isActiveRow: boolean) {
  // Peringkat 1 — Emas (Signature Gold Website)
  if (rank === 1) {
    return {
      cardClass:
        "border-[#C89B3C] bg-[linear-gradient(135deg,#FFFDF4_0%,#FCE7A2_48%,#D7AE46_100%)] text-[#04182b] shadow-[0_10px_24px_-8px_rgba(215,174,70,0.48)]",
      rankBadgeClass:
        "bg-[#04182b] text-[#F3D77D] ring-1 ring-[#04182b]/20 shadow-2xs",
      avatarImgRing: "ring-2 ring-[#04182b]/25",
      avatarFallbackClass: "bg-[#04182b] text-[#F3D77D] ring-2 ring-white/80",
      primaryText: "text-[#04182b]",
      secondaryText: "text-[#072c4d]/80 font-medium",
      barTrackClass: "bg-white/80 ring-1 ring-[#04182b]/10",
      useLightSegments: false,
      sectionLabelText: "text-[#04182b]",
      passedText: "text-emerald-950",
      passedDot: "bg-emerald-600",
      failedText: "text-rose-900",
      failedDot: "bg-rose-600",
      actionBtnClass:
        "border border-[#04182b]/20 bg-white/70 text-[#04182b] hover:bg-white",
    };
  }

  // Peringkat 2 — Biru (Signature Deep Ocean Blue Website)
  if (rank === 2) {
    return {
      cardClass:
        "border-[#0c4f82] bg-[linear-gradient(135deg,#04182b_0%,#072c4d_52%,#0c4f82_100%)] text-white shadow-[0_10px_24px_-8px_rgba(12,79,130,0.45)]",
      rankBadgeClass: "bg-white/15 text-white ring-1 ring-white/35",
      avatarImgRing: "ring-2 ring-white",
      avatarFallbackClass: "bg-white text-[#072c4d] ring-2 ring-white/60",
      primaryText: "text-white",
      secondaryText: "text-sky-100/85",
      barTrackClass: "bg-white/20",
      useLightSegments: true,
      sectionLabelText: "text-sky-100",
      passedText: "text-emerald-200",
      passedDot: "bg-emerald-300",
      failedText: "text-amber-200",
      failedDot: "bg-amber-300",
      actionBtnClass:
        "border border-white/25 bg-white/15 text-white hover:bg-white/25",
    };
  }

  // Peringkat 3 — Bronze (Warm Metallic Bronze Serasi Gaya Website)
  if (rank === 3) {
    return {
      cardClass:
        "border-[#B87333]/75 bg-[linear-gradient(135deg,#FFF8F1_0%,#EFC8A2_48%,#C6834B_100%)] text-[#2A1405] shadow-[0_10px_24px_-8px_rgba(184,115,51,0.4)]",
      rankBadgeClass:
        "bg-[#3B1D08] text-[#FDE4C8] ring-1 ring-[#3B1D08]/20 shadow-2xs",
      avatarImgRing: "ring-2 ring-[#3B1D08]/25",
      avatarFallbackClass: "bg-[#3B1D08] text-[#FDE4C8] ring-2 ring-white/80",
      primaryText: "text-[#2A1405]",
      secondaryText: "text-[#4A250B]/85 font-medium",
      barTrackClass: "bg-white/80 ring-1 ring-[#3B1D08]/10",
      useLightSegments: false,
      sectionLabelText: "text-[#2A1405]",
      passedText: "text-emerald-950",
      passedDot: "bg-emerald-600",
      failedText: "text-rose-950",
      failedDot: "bg-rose-600",
      actionBtnClass:
        "border border-[#3B1D08]/20 bg-white/70 text-[#2A1405] hover:bg-white",
    };
  }

  // Peringkat 4 dst. — Kartu Putih Bersih
  return {
    cardClass: isActiveRow
      ? "border-[#0c4f82]/55 bg-white text-slate-800 ring-2 ring-[#0c4f82]/15 shadow-xs"
      : "border-slate-200/80 bg-white text-slate-800 shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:border-slate-300 hover:shadow-xs",
    rankBadgeClass: "",
    avatarImgRing: "ring-1 ring-slate-200",
    avatarFallbackClass: "bg-[#072c4d] text-white",
    primaryText: "text-slate-900",
    secondaryText: "text-slate-500",
    barTrackClass: "bg-slate-100",
    useLightSegments: false,
    sectionLabelText: "text-slate-600",
    passedText: "text-emerald-600",
    passedDot: "bg-emerald-500",
    failedText: "text-rose-500",
    failedDot: "bg-rose-500",
    actionBtnClass:
      "border border-slate-200/80 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900",
  };
}

export function AdminLeaderboardClient({
  tryoutOptions,
  selectedTryoutId,
  leaderboard,
}: {
  tryoutOptions: TryoutLeaderboardOption[];
  selectedTryoutId: string | null;
  leaderboard: TryoutLeaderboardPayload | null;
}) {
  const router = useRouter();

  const [statusTab, setStatusTab] = useState<StatusTab>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortField, setSortField] = useState<SortField>("rank");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [currentPage, setCurrentPage] = useState(1);

  // Baris yang sedang disorot biru / dibuka menu gear / dibuka detail chevron
  const [highlightedUserId, setHighlightedUserId] = useState<string | null>(
    null,
  );
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [openGearUserId, setOpenGearUserId] = useState<string | null>(null);
  const [wrongSectionFilter, setWrongSectionFilter] = useState<string>("ALL");
  const [showWrongDetails, setShowWrongDetails] = useState<boolean>(true);

  // State konfirmasi reset & notifikasi
  const [confirmResetUser, setConfirmResetUser] =
    useState<LeaderboardParticipantRow | null>(null);
  const [confirmResetAllOpen, setConfirmResetAllOpen] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const itemsPerPage = 10;

  // Tutup popover gear saat klik di luar
  useEffect(() => {
    if (!openGearUserId) return;
    function handleDocClick() {
      setOpenGearUserId(null);
    }
    document.addEventListener("click", handleDocClick);
    return () => document.removeEventListener("click", handleDocClick);
  }, [openGearUserId]);

  // Reset state halaman & baris saat ganti paket tryout
  useEffect(() => {
    setCurrentPage(1);
    setExpandedUserId(null);
    setOpenGearUserId(null);
    setHighlightedUserId(null);
  }, [selectedTryoutId, leaderboard]);

  function handleSelectTryout(nextId: string) {
    setFeedbackBanner(null);
    router.push(`/dashboard/leaderboard?tryout=${encodeURIComponent(nextId)}`);
  }

  function handleSortClick(field: SortField) {
    if (sortField === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir(field === "score" ? "desc" : "asc");
    }
    setCurrentPage(1);
  }

  const sectionColorMap = useMemo(() => {
    const map = new Map<string, SectionPalette>();
    let customIdx = 0;
    (leaderboard?.sections ?? []).forEach((sec) => {
      const upper = sec.section.trim().toUpperCase();
      const isKnown =
        Boolean(NAMED_SECTION_PALETTES[upper]) ||
        upper.includes("TWK") ||
        upper.includes("TIU") ||
        upper.includes("TKP") ||
        upper.includes("SKD");
      map.set(sec.section, resolveSectionPalette(sec.section, customIdx));
      if (!isKnown) customIdx += 1;
    });
    return map;
  }, [leaderboard?.sections]);

  const filteredAndSortedRows = useMemo(() => {
    if (!leaderboard) return [];

    const q = searchQuery.trim().toLowerCase();
    const fromMs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const toMs = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null;

    const filtered = leaderboard.rows.filter((row) => {
      if (statusTab === "PASSED" && !row.isPassed) return false;
      if (statusTab === "FAILED" && row.isPassed) return false;

      if (q) {
        const hay =
          `${row.userName} ${row.institution ?? ""} ${row.userEmail} #${row.rank}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (fromMs !== null || toMs !== null) {
        const finishedMs = new Date(row.finishedAtIso).getTime();
        if (fromMs !== null && finishedMs < fromMs) return false;
        if (toMs !== null && finishedMs > toMs) return false;
      }

      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === "rank") {
        cmp = a.rank - b.rank;
      } else if (sortField === "duration") {
        cmp = a.durationSeconds - b.durationSeconds;
      } else if (sortField === "score") {
        cmp = a.totalScore - b.totalScore;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return sorted;
  }, [leaderboard, statusTab, searchQuery, dateFrom, dateTo, sortField, sortDir]);

  const totalFiltered = filteredAndSortedRows.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * itemsPerPage;
  const paginatedRows = filteredAndSortedRows.slice(
    startIdx,
    startIdx + itemsPerPage,
  );

  async function handleConfirmResetSingleUser() {
    if (!confirmResetUser || !leaderboard) return;
    setIsMutating(true);
    setFeedbackBanner(null);
    try {
      const res = await resetUserTryoutLeaderboardAction({
        tryoutId: leaderboard.tryout.id,
        userId: confirmResetUser.userId,
      });
      setIsMutating(false);
      if (!res.ok) {
        setFeedbackBanner({
          type: "error",
          message: res.error || "Gagal mereset skor peserta.",
        });
        return;
      }
      setFeedbackBanner({
        type: "success",
        message: `Skor & riwayat pengerjaan ${confirmResetUser.userName} berhasil direset (${res.deletedCount ?? 0} sesi dihapus).`,
      });
      setConfirmResetUser(null);
      setExpandedUserId(null);
      router.refresh();
    } catch {
      setIsMutating(false);
      setFeedbackBanner({
        type: "error",
        message: "Terjadi kesalahan jaringan saat mereset skor peserta.",
      });
    }
  }

  async function handleConfirmResetAll() {
    if (!leaderboard) return;
    setIsMutating(true);
    setFeedbackBanner(null);
    try {
      const res = await resetAllTryoutLeaderboardAction({
        tryoutId: leaderboard.tryout.id,
      });
      setIsMutating(false);
      if (!res.ok) {
        setFeedbackBanner({
          type: "error",
          message: res.error || "Gagal mereset papan peringkat paket tryout.",
        });
        return;
      }
      setFeedbackBanner({
        type: "success",
        message: `Seluruh papan peringkat "${leaderboard.tryout.title}" berhasil direset (${res.deletedCount ?? 0} data pengerjaan dibersihkan).`,
      });
      setConfirmResetAllOpen(false);
      setExpandedUserId(null);
      router.refresh();
    } catch {
      setIsMutating(false);
      setFeedbackBanner({
        type: "error",
        message: "Terjadi kesalahan jaringan saat mereset papan peringkat.",
      });
    }
  }

  // Bangun daftar nomor halaman ringkas (maksimal 5 tombol angka)
  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const maxVisible = 5;
    let start = Math.max(1, safePage - Math.floor(maxVisible / 2));
    const end = Math.min(totalPages, start + maxVisible - 1);
    start = Math.max(1, end - maxVisible + 1);
    for (let p = start; p <= end; p++) {
      pages.push(p);
    }
    return pages;
  }, [safePage, totalPages]);

  if (tryoutOptions.length === 0) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#072c4d]/10 text-[#072c4d]">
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
        <h1 className="mt-4 text-lg font-extrabold text-slate-900">
          Belum Ada Paket Tryout untuk Dipantau
        </h1>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600">
          Silakan buat paket simulasi tryout terlebih dahulu di menu Simulasi
          Tryout agar hasil skor dan peringkat peserta tercatat otomatis di sini.
        </p>
        <Link
          href="/dashboard/tryouts"
          className="mt-5 inline-flex h-10 items-center rounded-xl bg-[#072c4d] px-5 text-xs font-bold text-white transition hover:bg-[#04182b]"
        >
          Ke Menu Simulasi Tryout
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {isMutating && <BrandLoadingOverlay />}

      {/* ==================== BARIS KONTROL ATAS RAPAT KANAN (ALA DATA PENGGUNA) ==================== */}
      <div className="flex flex-wrap items-center justify-end gap-2.5">
        {/* Dropdown Pilih Paket Tryout */}
        <div className="min-w-[240px] flex-1 sm:flex-initial">
          <label htmlFor="admin-lb-tryout-select" className="sr-only">
            Pilih Paket Tryout
          </label>
          <select
            id="admin-lb-tryout-select"
            value={selectedTryoutId ?? ""}
            onChange={(e) => handleSelectTryout(e.target.value)}
            className="h-10 w-full cursor-pointer rounded-full border border-slate-200 bg-white px-4 text-xs font-extrabold text-slate-800 shadow-2xs transition focus:border-[#072c4d] focus:outline-none sm:max-w-md"
          >
            {tryoutOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                [{opt.category}] {opt.title} ({opt.finishedParticipantsCount}{" "}
                peserta)
              </option>
            ))}
          </select>
        </div>

        {/* Tombol Reset Seluruh Peringkat Paket Ini */}
        {leaderboard && (
          <button
            type="button"
            disabled={leaderboard.rows.length === 0 || isMutating}
            onClick={() => setConfirmResetAllOpen(true)}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 text-xs font-extrabold text-red-700 shadow-2xs transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-45"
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
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            <span>Reset Peringkat</span>
          </button>
        )}

        {/* Tombol Download / Export CSV (Serasi dengan Data Pengguna & Kompatibel Penuh di Excel) */}
        {leaderboard && (
          <button
            type="button"
            disabled={filteredAndSortedRows.length === 0}
            onClick={() =>
              downloadLeaderboardCsv(
                leaderboard,
                filteredAndSortedRows,
                statusTab,
              )
            }
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-[#072c4d] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[#04182b] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>Export CSV / Excel</span>
          </button>
        )}
      </div>

      {/* Notifikasi Aksi Reset */}
      {feedbackBanner && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-bold shadow-2xs ${feedbackBanner.type === "success"
            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
            : "border-red-200 bg-red-50 text-red-900"
            }`}
        >
          <span>{feedbackBanner.message}</span>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="cursor-pointer rounded-lg px-2 py-0.5 text-xs font-extrabold hover:bg-black/5"
          >
            ✕
          </button>
        </div>
      )}

      {/* Ringkasan Mini Statistik Paket + Legenda Warna Jenis Soal */}
      {leaderboard && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs">
            <p className="text-[11px] font-bold text-slate-500">
              Total Peserta Selesai
            </p>
            <p className="mt-1 text-xl font-extrabold text-slate-900">
              {leaderboard.stats.totalParticipants}
              <span className="ml-1 text-xs font-semibold text-slate-400">
                orang
              </span>
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs">
            <p className="text-[11px] font-bold text-slate-500">
              Memenuhi Passing Grade
            </p>
            <p className="mt-1 text-xl font-extrabold text-emerald-600">
              {leaderboard.stats.passedCount}
              <span className="ml-1.5 text-xs font-semibold text-slate-400">
                (PG: {leaderboard.tryout.passingScore})
              </span>
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs">
            <p className="text-[11px] font-bold text-slate-500">
              Skor Tertinggi
            </p>
            <p className="mt-1 text-xl font-extrabold text-[#0c4f82]">
              {leaderboard.stats.highestScore}
              <span className="ml-1 text-xs font-semibold text-slate-400">
                / {leaderboard.tryout.maxPossibleScore}
              </span>
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-2xs">
            <p className="text-[11px] font-bold text-slate-500">
              Rata-Rata Skor
            </p>
            <p className="mt-1 text-xl font-extrabold text-slate-900">
              {leaderboard.stats.averageScore}
              <span className="ml-1 text-xs font-semibold text-slate-400">
                poin
              </span>
            </p>
          </div>
        </div>
      )}

      {/* ==================== AREA TABEL UTAMA (SESUAI REFERENSI GAMBAR) ==================== */}
      {leaderboard && (
        <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-xs sm:p-6">
          {/* Baris Atas: Segmented Switch Ala Data Pengguna di Kiri + Search & Date Range di Kanan */}
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 xl:flex-row xl:items-center xl:justify-between">
            {/* Segmented Switch Persis Gaya "Data Peserta / Data Administrator" di Data Pengguna */}
            <div
              role="tablist"
              aria-label="Filter status kelulusan peserta"
              className="inline-flex flex-wrap rounded-2xl bg-slate-100 p-1.5"
            >
              {(
                [
                  {
                    id: "ALL" as const,
                    label: "Semua Peserta",
                    count: leaderboard.stats.totalParticipants,
                  },
                  {
                    id: "PASSED" as const,
                    label: "Lulus PG",
                    count: leaderboard.stats.passedCount,
                  },
                  {
                    id: "FAILED" as const,
                    label: "Belum Lulus",
                    count: leaderboard.stats.failedCount,
                  },
                ] as const
              ).map((tab) => {
                const isActive = statusTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setStatusTab(tab.id);
                      setCurrentPage(1);
                    }}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition sm:text-sm ${isActive
                      ? "bg-[#072c4d] text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                      }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${isActive
                        ? "bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] text-[#04182b]"
                        : "bg-slate-200 text-slate-700"
                        }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Kanan: Search + Date Picker Pills ("31 Jul 2020 to 03 Aug 2020") */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[190px] flex-1 sm:w-56 sm:flex-initial">
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Cari nama atau instansi..."
                  aria-label="Cari peserta atau instansi"
                  className="h-9 w-full rounded-xl border border-slate-200/90 bg-slate-50/90 pr-3 pl-8 text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:border-[#1358b8] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex h-9 items-center rounded-xl border border-slate-200/90 bg-slate-50/90 px-2.5">
                  <input
                    type="date"
                    aria-label="Dari tanggal"
                    value={dateFrom}
                    onChange={(e) => {
                      setDateFrom(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="bg-transparent text-[11px] font-bold text-slate-700 focus:outline-none"
                  />
                </div>
                <span className="text-[11px] font-extrabold text-slate-500">
                  to
                </span>
                <div className="relative flex h-9 items-center rounded-xl border border-slate-200/90 bg-slate-50/90 px-2.5">
                  <input
                    type="date"
                    aria-label="Sampai tanggal"
                    value={dateTo}
                    onChange={(e) => {
                      setDateTo(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="bg-transparent text-[11px] font-bold text-slate-700 focus:outline-none"
                  />
                </div>
                {(dateFrom || dateTo) && (
                  <button
                    type="button"
                    onClick={() => {
                      setDateFrom("");
                      setDateTo("");
                      setCurrentPage(1);
                    }}
                    title="Hapus filter tanggal"
                    className="cursor-pointer rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-200"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Legenda Jenis Soal untuk Bar Horizontal */}
          {leaderboard.sections.length > 0 && (
            <div className="mt-3.5 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-bold text-slate-500">
                Komposisi Bar Jenis Soal:
              </span>
              {leaderboard.sections.map((sec) => {
                const pal =
                  sectionColorMap.get(sec.section) ??
                  resolveSectionPalette(sec.section, 0);
                return (
                  <span
                    key={sec.section}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-0.5 font-bold text-slate-700"
                  >
                    <span
                      aria-hidden="true"
                      className={`h-2 w-2 rounded-full ${pal.dot}`}
                    />
                    <span>{sec.section}</span>
                    <span className="font-normal text-slate-400">
                      (Maks {sec.maxScore}
                      {sec.passingScore !== null
                        ? ` • PG ${sec.passingScore}`
                        : ""}
                      )
                    </span>
                  </span>
                );
              })}
            </div>
          )}

          {/* Area Scroll Horizontal Responsif untuk Floating Rows */}
          <div
            className={`mt-4 overflow-x-auto xl:overflow-visible ${openGearUserId ? "pb-28 xl:pb-2" : "pb-2"
              }`}
          >
            <div className="min-w-[880px] xl:min-w-0">
              {/* Header Kolom Bersih Tanpa Garis Berat (Persis Referensi) */}
              <div className="grid grid-cols-12 items-center px-4 py-2.5 text-[11px] font-extrabold tracking-wide text-slate-500">
                <div className="col-span-1">
                  <button
                    type="button"
                    onClick={() => handleSortClick("rank")}
                    className="inline-flex cursor-pointer items-center gap-1 hover:text-slate-900"
                  >
                    <span>Peringkat</span>
                    <span aria-hidden="true" className="text-[10px]">
                      {sortField === "rank"
                        ? sortDir === "asc"
                          ? "▾"
                          : "▴"
                        : "▾"}
                    </span>
                  </button>
                </div>

                <div className="col-span-3">Peserta &amp; Instansi</div>

                <div className="col-span-3 pr-3">Progres Skor Jenis Soal</div>

                <div className="col-span-2">
                  <button
                    type="button"
                    onClick={() => handleSortClick("duration")}
                    className="inline-flex cursor-pointer items-center gap-1 hover:text-slate-900"
                  >
                    <span>Waktu Pengerjaan</span>
                    <span aria-hidden="true" className="text-[10px]">
                      {sortField === "duration"
                        ? sortDir === "asc"
                          ? "▾"
                          : "▴"
                        : "▾"}
                    </span>
                  </button>
                </div>

                <div className="col-span-1">
                  <button
                    type="button"
                    onClick={() => handleSortClick("score")}
                    className="inline-flex cursor-pointer items-center gap-1 hover:text-slate-900"
                  >
                    <span>Skor</span>
                    <span aria-hidden="true" className="text-[10px]">
                      {sortField === "score"
                        ? sortDir === "asc"
                          ? "▴"
                          : "▾"
                        : "▾"}
                    </span>
                  </button>
                </div>

                <div className="col-span-1">Status</div>

                <div className="col-span-1 text-right">Action</div>
              </div>

              {/* Daftar Floating Card Rows */}
              {paginatedRows.length > 0 ? (
                <div className="mt-1 space-y-2.5">
                  {paginatedRows.map((row) => {
                    const isExpanded = expandedUserId === row.userId;
                    const isGearOpen = openGearUserId === row.userId;
                    const isActiveRow =
                      highlightedUserId === row.userId ||
                      isExpanded ||
                      isGearOpen;
                    const rowTheme = getRankRowTheme(row.rank, isActiveRow);

                    const maxScoreSafe = Math.max(1, row.maxPossibleScore);

                    return (
                      <div key={row.userId} className="relative">
                        {/* Kartu Baris Melayang */}
                        <div
                          onClick={() => setHighlightedUserId(row.userId)}
                          className={`grid cursor-pointer grid-cols-12 items-center rounded-2xl border px-4 py-3 transition-all duration-200 ${rowTheme.cardClass}`}
                        >
                          {/* 1. Peringkat */}
                          <div className="col-span-1 flex items-center">
                            {row.rank <= 3 ? (
                              <span
                                className={`inline-flex min-w-[34px] items-center justify-center rounded-lg px-2 py-0.5 text-xs font-extrabold ${rowTheme.rankBadgeClass}`}
                              >
                                #{row.rank}
                              </span>
                            ) : (
                              <span
                                className={`text-xs font-extrabold ${rowTheme.primaryText}`}
                              >
                                #{row.rank}
                              </span>
                            )}
                          </div>

                          {/* 2. Nama + Instansi di Bawah Nama (1 Kolom bersama Avatar) */}
                          <div className="col-span-3 flex min-w-0 items-center gap-3 pr-3">
                            {row.userImage ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={row.userImage}
                                alt={row.userName}
                                className={`h-9 w-9 shrink-0 rounded-full object-cover ${rowTheme.avatarImgRing}`}
                              />
                            ) : (
                              <span
                                aria-hidden="true"
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${rowTheme.avatarFallbackClass}`}
                              >
                                {getInitials(row.userName)}
                              </span>
                            )}

                            <div className="min-w-0">
                              <p
                                className={`truncate text-xs font-extrabold sm:text-[13px] ${rowTheme.primaryText}`}
                              >
                                {row.userName}
                              </p>
                              <p
                                className={`mt-0.5 truncate text-[11px] leading-tight ${rowTheme.secondaryText}`}
                              >
                                {row.institution || "Instansi belum diisi"}
                              </p>
                            </div>
                          </div>

                          {/* 3. Bar Horizontal Berdasarkan Jenis Soal */}
                          <div className="col-span-3 pr-5">
                            {row.sectionScores.length > 0 ? (
                              <div>
                                {/* Track Bar Horizontal Multi-Segmen per Jenis Soal */}
                                <div
                                  className={`flex h-2.5 w-full overflow-hidden rounded-full p-[1px] ${rowTheme.barTrackClass}`}
                                >
                                  {row.sectionScores.map((sec, sIdx) => {
                                    const pal =
                                      sectionColorMap.get(sec.section) ??
                                      resolveSectionPalette(sec.section, sIdx);
                                    const widthPct = Math.max(
                                      0,
                                      Math.min(
                                        100,
                                        (sec.score / maxScoreSafe) * 100,
                                      ),
                                    );
                                    if (widthPct <= 0) return null;
                                    return (
                                      <div
                                        key={sec.section}
                                        style={{ width: `${widthPct}%` }}
                                        title={`${sec.section}: ${sec.score} / ${sec.maxScore}${sec.passingScore !== null
                                          ? ` (PG: ${sec.passingScore})`
                                          : ""
                                          }`}
                                        className={`h-full transition-all first:rounded-l-full last:rounded-r-full ${sIdx > 0 ? "ml-[1.5px]" : ""
                                          } ${rowTheme.useLightSegments
                                            ? pal.barActive
                                            : pal.bar
                                          }`}
                                      />
                                    );
                                  })}
                                </div>

                                {/* Label Skor Ringkas Tiap Jenis Soal di Bawah Bar */}
                                <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10.5px]">
                                  {row.sectionScores.map((sec, sIdx) => {
                                    const pal =
                                      sectionColorMap.get(sec.section) ??
                                      resolveSectionPalette(sec.section, sIdx);
                                    return (
                                      <span
                                        key={sec.section}
                                        className={`inline-flex items-center gap-1 font-bold ${rowTheme.sectionLabelText}`}
                                      >
                                        <span
                                          aria-hidden="true"
                                          className={`h-1.5 w-1.5 rounded-full ${rowTheme.useLightSegments
                                            ? pal.dotActive
                                            : pal.dot
                                            }`}
                                        />
                                        <span>
                                          {sec.section}: {sec.score}
                                        </span>
                                      </span>
                                    );
                                  })}
                                </div>
                              </div>
                            ) : (
                              <span
                                className={`text-[11px] ${rowTheme.secondaryText}`}
                              >
                                -
                              </span>
                            )}
                          </div>

                          {/* 4. Waktu Pengerjaan */}
                          <div className="col-span-2">
                            <p
                              className={`text-xs font-extrabold ${rowTheme.primaryText}`}
                            >
                              {formatDurationId(row.durationSeconds)}
                            </p>
                            <p
                              className={`mt-0.5 text-[10.5px] ${rowTheme.secondaryText}`}
                            >
                              {formatShortDateId(row.finishedAtIso)}
                            </p>
                          </div>

                          {/* 5. Skor Total */}
                          <div className="col-span-1">
                            <p
                              className={`text-xs font-extrabold sm:text-sm ${rowTheme.primaryText}`}
                            >
                              {row.totalScore}
                              <span
                                className={`ml-0.5 text-[10px] font-semibold ${rowTheme.secondaryText}`}
                              >
                                /{row.maxPossibleScore}
                              </span>
                            </p>
                          </div>

                          {/* 6. Status Kelulusan (Dot + Label ala Referensi) */}
                          <div className="col-span-1">
                            <span
                              className={`inline-flex items-center gap-1.5 text-[11px] font-extrabold ${row.isPassed
                                ? rowTheme.passedText
                                : rowTheme.failedText
                                }`}
                            >
                              <span
                                aria-hidden="true"
                                className={`h-2 w-2 shrink-0 rounded-full ${row.isPassed
                                  ? rowTheme.passedDot
                                  : rowTheme.failedDot
                                  }`}
                              />
                              <span>
                                {row.isPassed ? "Lulus PG" : "Belum PG"}
                              </span>
                            </span>
                          </div>

                          {/* 7. Action: Tombol Gear (⚙) & Tombol Chevron (⌄) Persis Referensi */}
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="col-span-1 flex items-center justify-end gap-1.5"
                          >
                            {/* Tombol Gear Action Menu */}
                            <div className="relative">
                              <button
                                type="button"
                                aria-label={`Aksi untuk ${row.userName}`}
                                aria-expanded={isGearOpen}
                                onClick={() => {
                                  setHighlightedUserId(row.userId);
                                  setOpenGearUserId((prev) =>
                                    prev === row.userId ? null : row.userId,
                                  );
                                }}
                                className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition ${rowTheme.actionBtnClass}`}
                              >
                                <svg
                                  className="h-4 w-4"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <circle cx="12" cy="12" r="3" />
                                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                                </svg>
                              </button>

                              {/* Popover Menu Setting Peserta (⚙) */}
                              {isGearOpen && (
                                <div
                                  role="menu"
                                  className="absolute top-9 right-0 z-40 w-52 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 text-slate-800 shadow-xl"
                                >
                                  {row.userWhatsapp && (
                                    <>
                                      <a
                                        href={`https://wa.me/${row.userWhatsapp.replace(/\D/g, "")}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        role="menuitem"
                                        onClick={() => setOpenGearUserId(null)}
                                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-slate-700 transition hover:bg-slate-100"
                                      >
                                        <span>Hubungi WhatsApp</span>
                                      </a>
                                      <div className="my-1 border-t border-slate-100" />
                                    </>
                                  )}

                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenGearUserId(null);
                                      setConfirmResetUser(row);
                                    }}
                                    className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-extrabold text-red-600 transition hover:bg-red-50"
                                  >
                                    <svg
                                      className="h-3.5 w-3.5 shrink-0"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="2.2"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                                      />
                                    </svg>
                                    <span>Reset Skor Peserta</span>
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Tombol Chevron Expand Detail (⌄) */}
                            <button
                              type="button"
                              aria-label={`Buka rincian nilai ${row.userName}`}
                              aria-expanded={isExpanded}
                              onClick={() => {
                                setHighlightedUserId(row.userId);
                                setWrongSectionFilter("ALL");
                                setShowWrongDetails(true);
                                setExpandedUserId((prev) =>
                                  prev === row.userId ? null : row.userId,
                                );
                              }}
                              className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition ${rowTheme.actionBtnClass}`}
                            >
                              <svg
                                className={`h-4 w-4 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""
                                  }`}
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <polyline points="6 9 12 15 18 9" />
                              </svg>
                            </button>
                          </div>
                        </div>

                        {/* Panel Expandable Detail Baris (Dibuka lewat Tombol Chevron ⌄) */}
                        {isExpanded && (
                          <div className="mx-2 mt-1.5 rounded-2xl border border-slate-200/90 bg-slate-50/90 p-4 shadow-inner sm:p-5">
                            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                              {/* Kiri (7/12): Bar Horizontal Individual per Jenis Soal */}
                              <div className="space-y-3 lg:col-span-7">
                                <p className="text-xs font-extrabold text-slate-800">
                                  Rincian Bar Skor Berdasarkan Jenis Soal
                                </p>
                                <div className="space-y-2.5">
                                  {row.sectionScores.map((sec, sIdx) => {
                                    const pal =
                                      sectionColorMap.get(sec.section) ??
                                      resolveSectionPalette(sec.section, sIdx);
                                    const pct =
                                      sec.maxScore > 0
                                        ? Math.min(
                                          100,
                                          Math.round(
                                            (sec.score / sec.maxScore) * 100,
                                          ),
                                        )
                                        : 0;

                                    return (
                                      <div
                                        key={sec.section}
                                        className="rounded-xl border border-slate-200/80 bg-white p-3"
                                      >
                                        <div className="flex items-center justify-between text-xs">
                                          <div className="flex items-center gap-2">
                                            <span
                                              className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${pal.badgeBg}`}
                                            >
                                              {sec.section}
                                            </span>
                                            {sec.passingScore !== null && (
                                              <span
                                                className={`text-[10.5px] font-bold ${sec.isPassed
                                                  ? "text-emerald-600"
                                                  : "text-rose-600"
                                                  }`}
                                              >
                                                PG: {sec.passingScore} (
                                                {sec.isPassed
                                                  ? "Lulus"
                                                  : "Belum Lulus"}
                                                )
                                              </span>
                                            )}
                                          </div>
                                          <span className="font-extrabold text-slate-900">
                                            {sec.score}{" "}
                                            <span className="font-normal text-slate-400">
                                              / {sec.maxScore} ({pct}%)
                                            </span>
                                          </span>
                                        </div>

                                        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                          <div
                                            style={{ width: `${pct}%` }}
                                            className={`h-full rounded-full transition-all ${pal.bar}`}
                                          />
                                        </div>

                                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[10.5px] font-bold">
                                          <span className="text-emerald-700">
                                            {sec.correctCount} Benar
                                          </span>
                                          <span className="text-slate-300">
                                            •
                                          </span>
                                          <span className="text-rose-600">
                                            {sec.wrongCount} Kurang Tepat
                                          </span>
                                          <span className="text-slate-300">
                                            •
                                          </span>
                                          <span className="text-slate-500">
                                            ○ {sec.emptyCount} Kosong
                                          </span>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Kanan (5/12): Statistik Jawaban & Informasi Pengerjaan */}
                              <div className="lg:col-span-5">
                                <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                                  <p className="text-xs font-extrabold text-slate-800">
                                    Informasi Pengerjaan Peserta
                                  </p>
                                  <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
                                    <div className="rounded-lg bg-emerald-50 p-2">
                                      <p className="text-[10px] font-bold text-emerald-700">
                                        Benar
                                      </p>
                                      <p className="text-sm font-extrabold text-emerald-900">
                                        {row.correctCount}
                                      </p>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setWrongSectionFilter("ALL");
                                        setShowWrongDetails((v) => !v);
                                      }}
                                      title="Klik untuk menampilkan/menyembunyikan daftar soal kurang tepat"
                                      className={`cursor-pointer rounded-lg p-2 transition ${showWrongDetails &&
                                        row.wrongAnswers.length > 0
                                        ? "bg-rose-100 ring-1 ring-rose-300"
                                        : "bg-rose-50 hover:bg-rose-100"
                                        }`}
                                    >
                                      <p className="text-[10px] font-bold text-rose-700">
                                        Kurang Tepat
                                      </p>
                                      <p className="text-sm font-extrabold text-rose-900">
                                        {row.wrongCount}
                                      </p>
                                    </button>
                                    <div className="rounded-lg bg-slate-100 p-2">
                                      <p className="text-[10px] font-bold text-slate-600">
                                        Kosong
                                      </p>
                                      <p className="text-sm font-extrabold text-slate-800">
                                        {row.emptyCount}
                                      </p>
                                    </div>
                                  </div>

                                  <dl className="mt-3 space-y-1.5 text-[11px] text-slate-600">
                                    <div className="flex justify-between gap-2">
                                      <dt className="font-semibold text-slate-500">
                                        Email:
                                      </dt>
                                      <dd className="truncate font-bold text-slate-800">
                                        {row.userEmail}
                                      </dd>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                      <dt className="font-semibold text-slate-500">
                                        Waktu Selesai:
                                      </dt>
                                      <dd className="font-bold text-slate-800">
                                        {formatDateTimeId(row.finishedAtIso)}
                                      </dd>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                      <dt className="font-semibold text-slate-500">
                                        Total Percobaan:
                                      </dt>
                                      <dd className="font-bold text-slate-800">
                                        {row.totalAttemptsCount}x (Skor resmi:
                                        Percobaan #{row.attemptNumber})
                                      </dd>
                                    </div>
                                  </dl>
                                </div>
                              </div>
                            </div>

                            {/* ==================== DAFTAR RINCIAN SOAL YANG KURANG TEPAT ==================== */}
                            <div className="mt-4 border-t border-slate-200/80 pt-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setShowWrongDetails((v) => !v)
                                  }
                                  className="inline-flex cursor-pointer items-center gap-2 text-left"
                                >
                                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-rose-100 text-xs font-extrabold text-rose-700">
                                    ✕
                                  </span>
                                  <span className="text-xs font-extrabold text-slate-900">
                                    Rincian Jawaban Kurang Tepat (
                                    {row.wrongAnswers.length} Soal)
                                  </span>
                                  <span className="text-[11px] font-bold text-[#1358b8]">
                                    {showWrongDetails
                                      ? "Sembunyikan ▴"
                                      : "Tampilkan ▾"}
                                  </span>
                                </button>

                                {/* Filter Cepat Soal Kurang Tepat Berdasarkan Jenis Soal */}
                                {showWrongDetails &&
                                  row.wrongAnswers.length > 0 && (
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setWrongSectionFilter("ALL")
                                        }
                                        className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold transition ${wrongSectionFilter === "ALL"
                                          ? "bg-[#072c4d] text-white"
                                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                                          }`}
                                      >
                                        Semua ({row.wrongAnswers.length})
                                      </button>
                                      {row.sectionScores
                                        .filter((s) => s.wrongCount > 0)
                                        .map((s) => (
                                          <button
                                            key={s.section}
                                            type="button"
                                            onClick={() =>
                                              setWrongSectionFilter(s.section)
                                            }
                                            className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold transition ${wrongSectionFilter === s.section
                                              ? "bg-rose-600 text-white"
                                              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                                              }`}
                                          >
                                            {s.section} ({s.wrongCount})
                                          </button>
                                        ))}
                                    </div>
                                  )}
                              </div>

                              {showWrongDetails && (
                                <div className="mt-3">
                                  {row.wrongAnswers.length > 0 ? (
                                    <div className="max-h-80 space-y-2.5 overflow-y-auto pr-1">
                                      {row.wrongAnswers
                                        .filter(
                                          (w) =>
                                            wrongSectionFilter === "ALL" ||
                                            w.section === wrongSectionFilter,
                                        )
                                        .map((w) => {
                                          const pal =
                                            sectionColorMap.get(w.section) ??
                                            resolveSectionPalette(w.section, 0);
                                          return (
                                            <div
                                              key={w.questionId}
                                              className="rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-2xs"
                                            >
                                              <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex items-center gap-1.5">
                                                  <span className="rounded-md bg-[#072c4d] px-2 py-0.5 text-[10.5px] font-extrabold text-white">
                                                    Soal #{w.questionNumber}
                                                  </span>
                                                  <span
                                                    className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${pal.badgeBg}`}
                                                  >
                                                    {w.section}
                                                  </span>
                                                </div>

                                                <span
                                                  className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold ${w.earnedScore > 0
                                                    ? "bg-amber-100 text-amber-900"
                                                    : "bg-rose-100 text-rose-800"
                                                    }`}
                                                >
                                                  +{w.earnedScore} /{" "}
                                                  {w.maxScore} Poin
                                                </span>
                                              </div>

                                              {/* Pertanyaan */}
                                              <p className="mt-2 text-xs leading-relaxed font-semibold text-slate-800">
                                                <MathText
                                                  text={w.questionContent}
                                                />
                                              </p>

                                              {w.questionImageUrl && (
                                                <div className="mt-2">
                                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                                  <img
                                                    src={w.questionImageUrl}
                                                    alt={`Gambar soal nomor ${w.questionNumber}`}
                                                    className="max-h-32 rounded-lg border border-slate-200 bg-slate-50 object-contain p-1"
                                                  />
                                                </div>
                                              )}

                                              {/* Perbandingan Jawaban Peserta vs Kunci / Skor Maks */}
                                              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                                                <div className="rounded-lg border border-rose-200/80 bg-rose-50/70 px-3 py-2 text-[11px]">
                                                  <p className="font-extrabold text-rose-700">
                                                    Jawaban Peserta (
                                                    {w.selectedLabel}) • +
                                                    {w.earnedScore} Poin
                                                  </p>
                                                  <p className="mt-0.5 leading-snug font-medium text-rose-950">
                                                    <MathText
                                                      text={w.selectedContent}
                                                    />
                                                  </p>
                                                </div>

                                                <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-3 py-2 text-[11px]">
                                                  <p className="font-extrabold text-emerald-700">
                                                    Kunci / Skor Maks (
                                                    {w.correctLabel}) • +
                                                    {w.maxScore} Poin
                                                  </p>
                                                  <p className="mt-0.5 leading-snug font-medium text-emerald-950">
                                                    <MathText
                                                      text={w.correctContent}
                                                    />
                                                  </p>
                                                </div>
                                              </div>
                                            </div>
                                          );
                                        })}
                                    </div>
                                  ) : (
                                    <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-4 py-3 text-xs font-bold text-emerald-800">
                                      Tidak ada jawaban yang kurang tepat pada
                                      percobaan ini.
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-2 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 py-12 text-center">
                  <p className="text-sm font-extrabold text-slate-800">
                    Belum Ada Data Peringkat yang Sesuai
                  </p>
                  <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
                    {leaderboard.rows.length === 0
                      ? "Belum ada peserta yang menyelesaikan paket tryout ini."
                      : "Coba ubah tab status kelulusan, kata kunci pencarian, atau rentang tanggal di atas."}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Footer Pagination Persis Referensi ("Showing 01-10 of 28" + "< 1 2 3 4 5 >") */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs">
            <p className="font-bold text-slate-500">
              {totalFiltered > 0 ? (
                <>
                  Showing {padTwo(startIdx + 1)}-
                  {padTwo(Math.min(startIdx + itemsPerPage, totalFiltered))} of{" "}
                  {totalFiltered}
                </>
              ) : (
                "Showing 00 of 0"
              )}
            </p>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                aria-label="Halaman sebelumnya"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35"
              >
                ‹
              </button>

              {pageNumbers.map((pageNum) => {
                const active = pageNum === safePage;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={`flex h-8 min-w-[30px] cursor-pointer items-center justify-center rounded-lg px-2 text-xs font-extrabold transition ${active
                      ? "bg-[#1358b8]/10 text-[#1358b8]"
                      : "text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      }`}
                  >
                    {pageNum}
                  </button>
                );
              })}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                aria-label="Halaman berikutnya"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35"
              >
                ›
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ==================== MODAL KONFIRMASI RESET PER PESERTA ==================== */}
      <ConfirmActionModal
        open={Boolean(confirmResetUser)}
        title="Reset Skor Peserta Ini?"
        description={
          confirmResetUser ? (
            <span>
              Seluruh riwayat pengerjaan{" "}
              <strong>{confirmResetUser.userName}</strong> pada paket{" "}
              <strong>{leaderboard?.tryout.title}</strong> akan dihapus dari
              papan peringkat dan peserta dapat mengerjakan ulang dari Percobaan
              #1.
            </span>
          ) : null
        }
        confirmLabel="Ya, Reset Peserta"
        cancelLabel="Batal"
        variant="danger"
        disabled={isMutating}
        onCancel={() => setConfirmResetUser(null)}
        onConfirm={() => void handleConfirmResetSingleUser()}
      />

      {/* ==================== MODAL KONFIRMASI RESET SELURUH PAKET TRYOUT ==================== */}
      <ConfirmActionModal
        open={confirmResetAllOpen}
        title="Reset Seluruh Peringkat Paket Ini?"
        description={
          leaderboard ? (
            <span>
              Tindakan ini akan menghapus seluruh skor &amp; riwayat pengerjaan
              dari <strong>{leaderboard.stats.totalParticipants} peserta</strong>{" "}
              pada paket <strong>{leaderboard.tryout.title}</strong>. Tindakan
              ini tercatat di Audit Log dan tidak dapat dibatalkan.
            </span>
          ) : null
        }
        confirmLabel="Ya, Reset Semua"
        cancelLabel="Batal"
        variant="danger"
        disabled={isMutating}
        onCancel={() => setConfirmResetAllOpen(false)}
        onConfirm={() => void handleConfirmResetAll()}
      />
    </div>
  );
}
