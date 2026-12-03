import type { BannerSlideItem } from "@/components/dashboard/hero-banner";
import type { LandingHeroConfigData } from "@/app/actions/landing-actions";

export type AdminActionQueueData = {
  waitingVerificationCount: number;
  unreadParticipantChatsCount: number;
  expiringSoonOrdersCount: number; // PENDING & sisa batas waktu < 3 jam
  lockedOrBannedUsersCount: number;
  totalTasksCount: number;
};

export type AdminKpiMetrics = {
  thisMonthRevenue: number;
  lastMonthRevenue: number;
  revenueGrowthPct: number | null; // null jika bulan lalu Rp 0
  totalAllTimeRevenue: number;
  thisMonthPaidCount: number;
  activeProMembersCount: number;
  totalParticipantsCount: number;
  newParticipants7d: number;
  newParticipants30d: number;
  conversionRatePct: number; // % peserta yang pernah/sedang berlangganan Pro
  everProParticipantsCount: number;
};

export type AdminDailyTrendPoint = {
  dateKey: string; // YYYY-MM-DD
  labelShort: string; // "02 Des"
  labelFull: string; // "02 Desember 2026"
  revenue: number;
  paidOrdersCount: number;
  newUsersCount: number;
  newProCount: number;
  tryoutAttemptsCount: number;
};

export type AdminExpiringSubscriptionItem = {
  subscriptionId: string;
  userId: string;
  userName: string;
  userEmail: string;
  planName: string;
  endsAtIso: string;
  daysLeft: number;
};

export type AdminTryoutPerformanceItem = {
  id: string;
  slug: string;
  title: string;
  category: string;
  isPublished: boolean;
  questionCount: number;
  attemptsCount: number;
  avgScore: number | null;
  passRatePct: number | null;
};

export type AdminModulePerformanceItem = {
  id: string;
  slug: string;
  title: string;
  category: string;
  isPublished: boolean;
  chapterCount: number;
  readersCount: number;
};

export type AdminDraftContentItem = {
  id: string;
  type: "MODULE" | "TRYOUT";
  slug: string;
  title: string;
  category: string;
  itemCountLabel: string;
};

export type AdminActivityFeedItem = {
  id: string;
  kind:
    | "ORDER_CHECKOUT"
    | "ORDER_APPROVED"
    | "ORDER_REJECTED"
    | "ORDER_CANCELLED"
    | "PLAN_GRANTED"
    | "TRYOUT_FINISHED"
    | "USER_REGISTERED"
    | "MODULE_STUDIED";
  title: string;
  subtitle: string;
  timestampIso: string;
  href: string;
};

export type AdminDashboardFullData = {
  bannerSlides: BannerSlideItem[];
  landingConfig: LandingHeroConfigData;
  actionQueue: AdminActionQueueData;
  kpi: AdminKpiMetrics;
  dailyTrends: AdminDailyTrendPoint[]; // Rekaman harian mentah untuk agregasi Stockbit 7H..ALL
  platformStartDateKey: string;
  expiringSubscriptions: AdminExpiringSubscriptionItem[];
  topTryouts: AdminTryoutPerformanceItem[];
  topModules: AdminModulePerformanceItem[];
  draftContents: AdminDraftContentItem[];
  recentActivities: AdminActivityFeedItem[];
};

export function formatCompactRupiah(amount: number): string {
  if (amount >= 1_000_000_000) {
    return `Rp ${(amount / 1_000_000_000).toFixed(1).replace(/\.0$/, "")} M`;
  }
  if (amount >= 1_000_000) {
    return `Rp ${(amount / 1_000_000).toFixed(1).replace(/\.0$/, "")} Jt`;
  }
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatExactRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatRelativeTimeId(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (diffSec < 60) return "Baru saja";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay} hari lalu`;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
