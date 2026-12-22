export type UserAttemptRecord = {
  id: string;
  tryoutTitle: string;
  tryoutCategory: string;
  passingScore: number | null;
  score: number;
  correctCount: number;
  wrongCount: number;
  emptyCount: number;
  finishedAtIso: string | null;
  startedAtIso: string;
};

export type UserSubscriptionRecord = {
  id: string;
  planName: string;
  durationDays: number;
  status: "ACTIVE" | "EXPIRED" | "REVOKED";
  startsAtIso: string;
  endsAtIso: string;
  createdAtIso: string;
  grantedByName: string | null;
  invoiceNo: string | null;
  orderNote: string | null;
};

export type UserOrderRecord = {
  id: string;
  invoiceNo: string;
  planId: string;
  planName: string;
  planDurationDays: number;
  baseAmount: number;
  totalAmount: number;
  status:
    | "PENDING"
    | "WAITING_VERIFICATION"
    | "PAID"
    | "REJECTED"
    | "EXPIRED"
    | "CANCELLED";
  userNote: string | null;
  rejectReason: string | null;
  proofUrl: string | null;
  proofUploadedAtIso: string | null;
  paymentMethodName: string | null;
  verifiedByName: string | null;
  createdAtIso: string;
  verifiedAtIso: string | null;
  expiresAtIso: string;
  subscriptionStartsAtIso: string | null;
  subscriptionEndsAtIso: string | null;
};

export type LatestActivityReason =
  | "UPGRADE_PRO"
  | "UPDATE_PROFIL"
  | "LOGIN_BARU"
  | "PENGGUNA_BARU"
  | "AKTIVITAS_TERAKHIR";

export type AdminManagedUserItem = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: "ADMIN" | "PARTICIPANT";
  gender: "MALE" | "FEMALE" | null;
  whatsapp: string | null;
  domicile: string | null;
  institution: string | null;
  profileCompletedAtIso: string | null;
  isBanned: boolean;
  failedLoginAttempts: number;
  lockedUntilIso: string | null;
  isCurrentlyLocked: boolean;
  hasPassword: boolean;
  oauthProviders: string[];
  lastLoginAtIso: string | null;
  createdAtIso: string;
  updatedAtIso: string;
  // Info Langganan Pro Aktif
  isPremium: boolean;
  activePlanName: string | null;
  activeSubStartsAtIso: string | null;
  activeSubEndsAtIso: string | null;
  activeSubDaysLeft: number | null;
  latestProActivatedAtIso: string | null;
  // Statistik Tryout
  totalFinishedAttempts: number;
  highestScore: number | null;
  averageScore: number | null;
  latestPassed: boolean | null;
  // Penentu Urutan Paling Atas (Aktivitas Terbaru)
  latestActivityMs: number;
  latestActivityIso: string;
  latestActivityReason: LatestActivityReason;
  isRecent24h: boolean;
  // Riwayat Detail untuk Modal
  attemptsHistory: UserAttemptRecord[];
  subscriptionsHistory: UserSubscriptionRecord[];
  ordersHistory: UserOrderRecord[];
};

export type UsersSummaryData = {
  totalParticipants: number;
  totalAdmins: number;
  activePremiumParticipants: number;
  newUsersLast7Days: number;
  flaggedOrBannedCount: number;
};

export function formatDateTimeId(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  if (d.getUTCFullYear() >= 9999) return "Lifetime Access";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatDateOnlyId(iso: string | null): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  if (d.getUTCFullYear() >= 9999) return "Lifetime Access";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatRelativeAgo(iso: string | null): string {
  if (!iso) return "-";
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs)) return "-";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Baru saja";
  if (mins < 60) return `${mins} menit lalu`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} jam lalu`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days} hari lalu`;
  return formatDateOnlyId(iso);
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getActivityBadgeMeta(reason: LatestActivityReason): {
  label: string;
  className: string;
} {
  switch (reason) {
    case "UPGRADE_PRO":
      return {
        label: "Upgrade Pro Baru",
        className: "bg-amber-100 text-amber-900 border border-amber-300/80",
      };
    case "UPDATE_PROFIL":
      return {
        label: "Update Data Diri",
        className: "bg-sky-100 text-[#072c4d] border border-sky-300/80",
      };
    case "LOGIN_BARU":
      return {
        label: "Login Terbaru",
        className:
          "bg-emerald-100 text-emerald-900 border border-emerald-300/80",
      };
    case "PENGGUNA_BARU":
      return {
        label: "Pengguna Baru",
        className:
          "bg-[#F3D77D]/30 text-[#8A6418] border border-[#D7AE46]/45",
      };
    default:
      return {
        label: "Aktivitas Terakhir",
        className: "bg-slate-100 text-slate-700 border border-slate-200",
      };
  }
}

export function getInitials(name: string, email: string): string {
  const clean = (name || email || "U").trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function downloadUsersCsv(
  targetRows: AdminManagedUserItem[],
  activeRoleTab: "PARTICIPANT" | "ADMIN",
) {
  const headers = [
    "No",
    "Role",
    "Nama Lengkap",
    "Email",
    "Jenis Kelamin",
    "WhatsApp",
    "Asal Sekolah / Kampus / Instansi",
    "Alamat Domisili",
    "Status Paket",
    "Nama Paket Aktif",
    "Berakhir Pro",
    "Total Tryout Selesai",
    "Skor Tertinggi",
    "Status Akun",
    "Aktivitas Terbaru",
    "Waktu Aktivitas Terbaru",
    "Login Terakhir",
    "Tanggal Daftar",
  ];

  const escapeCsv = (val: string | number | null | undefined) => {
    let s = String(val ?? "")
      .replace(/[\r\n\t]+/g, " ")
      .replace(/[\x00-\x1F\x7F]/g, "")
      .replace(/"/g, '""');
    // Mitigasi ketat CSV / Spreadsheet Formula Injection saat dibuka di Excel / WPS / LibreOffice
    if (/^[\s\u00A0"']*[=+\-@|%]/.test(s)) {
      s = `'${s}`;
    }
    return `"${s}"`;
  };

  // Format nomor WhatsApp dengan pemisah strip ('+62 852-4xxx-xxxx) agar semua versi Excel/WPS/Sheets selalu membacanya sebagai teks literal (anti formula & anti E+11)
  const formatWhatsappForCsv = (rawWa: string | null | undefined) => {
    if (!rawWa) return `"-"`;
    const digits = rawWa.replace(/\D/g, "");
    if (!digits) return `"-"`;
    if (digits.startsWith("62") && digits.length >= 10) {
      const local = digits.slice(2);
      const p1 = local.slice(0, 3);
      const p2 = local.slice(3, 7);
      const p3 = local.slice(7);
      const formatted = `'+62 ${[p1, p2, p3].filter(Boolean).join("-")}`;
      return `"${formatted}"`;
    }
    return `"'+${digits}"`;
  };

  const lines = [
    "sep=,",
    headers.join(","),
    ...targetRows.map((u, idx) =>
      [
        idx + 1,
        u.role === "ADMIN" ? "Admin" : "Peserta",
        escapeCsv(u.name || "-"),
        escapeCsv(u.email),
        escapeCsv(
          u.gender === "MALE"
            ? "Laki-Laki"
            : u.gender === "FEMALE"
              ? "Perempuan"
              : "-",
        ),
        formatWhatsappForCsv(u.whatsapp),
        escapeCsv(u.institution || "-"),
        escapeCsv(u.domicile || "-"),
        escapeCsv(
          u.role === "ADMIN"
            ? "Akses Penuh Admin"
            : u.isPremium
              ? "PRO / PREMIUM"
              : "GRATIS",
        ),
        escapeCsv(u.activePlanName || "-"),
        escapeCsv(formatDateOnlyId(u.activeSubEndsAtIso)),
        u.totalFinishedAttempts,
        u.highestScore ?? "-",
        escapeCsv(
          u.isBanned
            ? "Dibekukan (Banned)"
            : u.isCurrentlyLocked
              ? "Terkunci Sementara"
              : "Aktif",
        ),
        escapeCsv(getActivityBadgeMeta(u.latestActivityReason).label),
        escapeCsv(formatDateTimeId(u.latestActivityIso)),
        escapeCsv(formatDateTimeId(u.lastLoginAtIso)),
        escapeCsv(formatDateTimeId(u.createdAtIso)),
      ].join(","),
    ),
  ];

  const blob = new Blob(["\uFEFF" + lines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const roleLabel = activeRoleTab === "PARTICIPANT" ? "peserta" : "admin";
  link.href = url;
  link.download = `data-${roleLabel}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
