import { prisma } from "@/lib/prisma";
import { PRO_SUBSCRIPTION_WHERE } from "@/lib/subscription-access";
import { syncExpiredBillingRecords } from "@/lib/billing-domain";
import { getLandingHeroConfig } from "@/app/actions/landing-actions";
import type { BannerSlideItem } from "@/components/dashboard/hero-banner";
import {
  formatExactRupiah,
  type AdminActivityFeedItem,
  type AdminDashboardFullData,
  type AdminDailyTrendPoint,
  type AdminDraftContentItem,
  type AdminExpiringSubscriptionItem,
  type AdminModulePerformanceItem,
  type AdminTryoutPerformanceItem,
} from "@/components/dashboard/admin/admin-dashboard-types";

function safeFetchActiveBanners(): Promise<BannerSlideItem[]> {
  const client = prisma as unknown as {
    dashboardBanner?: {
      findMany: (args: unknown) => Promise<BannerSlideItem[]>;
    };
  };
  if (!client.dashboardBanner?.findMany) {
    return Promise.resolve([]);
  }
  return client.dashboardBanner
    .findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    })
    .catch(() => [] as BannerSlideItem[]);
}

function formatLocalDayKey(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export async function loadAdminDashboardFullData(): Promise<AdminDashboardFullData> {
  const now = new Date();
  await syncExpiredBillingRecords(undefined, now);

  const threeHoursFromNow = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const thirtyDaysStart = new Date(
    startOfToday.getTime() - 29 * 24 * 60 * 60 * 1000,
  );

  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  // Batch 1: Banner, Konfigurasi Landing, & 4 Indikator Tugas Menunggu
  const [
    dbBanners,
    landingConfig,
    waitingVerificationCount,
    unreadParticipantChatsCount,
    expiringSoonOrdersCount,
    lockedOrBannedUsersCount,
  ] = await Promise.all([
    safeFetchActiveBanners(),
    getLandingHeroConfig(),
    prisma.order.count({
      where: { status: "WAITING_VERIFICATION" },
    }),
    prisma.message.count({
      where: {
        readAt: null,
        sender: { role: "PARTICIPANT" },
      },
    }),
    prisma.order.count({
      where: {
        status: "PENDING",
        expiresAt: { gt: now, lte: threeHoursFromNow },
      },
    }),
    prisma.user.count({
      where: {
        role: "PARTICIPANT",
        OR: [{ isBanned: true }, { lockedUntil: { gt: now } }],
      },
    }),
  ]);

  // Batch 2: Data Peserta, Pendapatan Order Lunas, & Riwayat Langganan
  const [allParticipants, paidOrders, allParticipantSubscriptions] =
    await Promise.all([
      prisma.user.findMany({
        where: { role: "PARTICIPANT" },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
          subscriptions: {
            where: PRO_SUBSCRIPTION_WHERE,
            select: { id: true },
            take: 1,
          },
        },
      }),
      prisma.order.findMany({
        where: {
          status: "PAID",
          totalAmount: { gt: 0 },
        },
        select: {
          id: true,
          totalAmount: true,
          createdAt: true,
          verifiedAt: true,
        },
      }),
      prisma.subscription.findMany({
        where: {
          user: { role: "PARTICIPANT" },
          ...PRO_SUBSCRIPTION_WHERE,
        },
        orderBy: { endsAt: "asc" },
        select: {
          id: true,
          userId: true,
          status: true,
          createdAt: true,
          endsAt: true,
          user: { select: { id: true, name: true, email: true } },
          planName: true,
          plan: { select: { name: true } },
        },
      }),
    ]);

  // Batch 3: Performa Konten & Jejak Aktivitas Terbaru
  const [
    allTryouts,
    allModules,
    moduleStudiedLogs,
    recentAuditLogs,
    recentFinishedAttempts,
  ] = await Promise.all([
    prisma.tryout.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        _count: { select: { questions: true } },
        attempts: {
          where: { status: "FINISHED" },
          select: { score: true, finishedAt: true, startedAt: true },
        },
      },
    }),
    prisma.module.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        _count: { select: { chapters: true } },
      },
    }),
    prisma.auditLog.findMany({
      where: { action: "MODULE_STUDIED", targetType: "Module" },
      select: { targetId: true, actorId: true },
    }),
    prisma.auditLog.findMany({
      where: {
        action: {
          in: [
            "ORDER_CHECKOUT_CREATED",
            "ORDER_APPROVED",
            "ORDER_REJECTED",
            "ORDER_CANCELLED_BY_USER",
            "PLAN_GRANTED_BY_ADMIN",
            "MODULE_STUDIED",
          ],
        },
      },
      orderBy: { createdAt: "desc" },
      take: 16,
      include: {
        actor: { select: { name: true, email: true, role: true } },
      },
    }),
    prisma.tryoutAttempt.findMany({
      where: { status: "FINISHED" },
      orderBy: { finishedAt: "desc" },
      take: 8,
      include: {
        user: { select: { name: true, email: true } },
        tryout: { select: { title: true, slug: true, passingScore: true } },
      },
    }),
  ]);

  // 1. Antrean Tugas Menunggu
  const totalTasksCount =
    waitingVerificationCount +
    unreadParticipantChatsCount +
    expiringSoonOrdersCount +
    lockedOrBannedUsersCount;

  // Map agregat harian sepanjang waktu (hanya hari yang punya data agar super ringan)
  const dailyMap = new Map<
    string,
    {
      revenue: number;
      paidOrdersCount: number;
      newUsersCount: number;
      newProCount: number;
      tryoutAttemptsCount: number;
    }
  >();

  let earliestMs = now.getTime();

  function touchDay(date: Date) {
    const ms = date.getTime();
    if (ms < earliestMs) earliestMs = ms;
    const key = formatLocalDayKey(date);
    let bucket = dailyMap.get(key);
    if (!bucket) {
      bucket = {
        revenue: 0,
        paidOrdersCount: 0,
        newUsersCount: 0,
        newProCount: 0,
        tryoutAttemptsCount: 0,
      };
      dailyMap.set(key, bucket);
    }
    return bucket;
  }

  // 2. KPI Pendapatan & Agregasi Harian Pendapatan
  let thisMonthRevenue = 0;
  let lastMonthRevenue = 0;
  let totalAllTimeRevenue = 0;
  let thisMonthPaidCount = 0;

  for (const ord of paidOrders) {
    const effectiveDate = ord.verifiedAt ?? ord.createdAt;
    totalAllTimeRevenue += ord.totalAmount;

    if (effectiveDate >= startOfThisMonth) {
      thisMonthRevenue += ord.totalAmount;
      thisMonthPaidCount += 1;
    } else if (
      effectiveDate >= startOfLastMonth &&
      effectiveDate < startOfThisMonth
    ) {
      lastMonthRevenue += ord.totalAmount;
    }

    const bucket = touchDay(effectiveDate);
    bucket.revenue += ord.totalAmount;
    bucket.paidOrdersCount += 1;
  }

  const revenueGrowthPct =
    lastMonthRevenue > 0
      ? Math.round(
          ((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100,
        )
      : null;

  // Langganan Aktif & Agregasi Aktivasi Pro Harian
  const activeSubscriptions = allParticipantSubscriptions.filter(
    (s) => s.status === "ACTIVE" && s.endsAt > now,
  );
  for (const sub of allParticipantSubscriptions) {
    const bucket = touchDay(sub.createdAt);
    bucket.newProCount += 1;
  }

  const uniqueActiveProUserIds = new Set(
    activeSubscriptions.map((s) => s.userId),
  );
  const activeProMembersCount = uniqueActiveProUserIds.size;

  const totalParticipantsCount = allParticipants.length;
  let newParticipants7d = 0;
  let newParticipants30d = 0;
  let everProParticipantsCount = 0;

  for (const p of allParticipants) {
    if (p.createdAt >= sevenDaysAgo) newParticipants7d += 1;
    if (p.createdAt >= thirtyDaysStart) newParticipants30d += 1;
    if (p.subscriptions.length > 0 || uniqueActiveProUserIds.has(p.id)) {
      everProParticipantsCount += 1;
    }

    const bucket = touchDay(p.createdAt);
    bucket.newUsersCount += 1;
  }

  const conversionRatePct =
    totalParticipantsCount > 0
      ? Math.round((everProParticipantsCount / totalParticipantsCount) * 1000) /
        10
      : 0;

  // 4. Langganan Pro yang Habis dalam <= 7 Hari
  const latestActiveSubByUser = new Map<
    string,
    (typeof activeSubscriptions)[number]
  >();
  for (const sub of activeSubscriptions) {
    const existing = latestActiveSubByUser.get(sub.userId);
    if (!existing || sub.endsAt > existing.endsAt) {
      latestActiveSubByUser.set(sub.userId, sub);
    }
  }

  const expiringSubscriptions: AdminExpiringSubscriptionItem[] = Array.from(
    latestActiveSubByUser.values(),
  )
    .filter((sub) => sub.endsAt <= sevenDaysFromNow)
    .sort((a, b) => a.endsAt.getTime() - b.endsAt.getTime())
    .slice(0, 8)
    .map((sub) => ({
      subscriptionId: sub.id,
      userId: sub.userId,
      userName: sub.user.name || "Peserta",
      userEmail: sub.user.email,
      planName: sub.plan?.name ?? sub.planName ?? "Paket Premium",
      endsAtIso: sub.endsAt.toISOString(),
      daysLeft: Math.max(
        1,
        Math.ceil(
          (sub.endsAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
        ),
      ),
    }));

  // 5. Performa Konten & Agregasi Pengerjaan Tryout Harian
  const draftContents: AdminDraftContentItem[] = [];

  const topTryouts: AdminTryoutPerformanceItem[] = allTryouts
    .map((t) => {
      if (!t.isPublished) {
        draftContents.push({
          id: t.id,
          type: "TRYOUT",
          slug: t.slug,
          title: t.title,
          category: t.category ?? "SKD CAT",
          itemCountLabel: `${t._count.questions} Soal`,
        });
      }

      const validScores: number[] = [];
      for (const att of t.attempts) {
        if (typeof att.score === "number") {
          validScores.push(att.score);
        }
        const attDate = att.finishedAt ?? att.startedAt;
        const bucket = touchDay(attDate);
        bucket.tryoutAttemptsCount += 1;
      }

      const attemptsCount = validScores.length;
      const avgScore =
        attemptsCount > 0
          ? Math.round(
              validScores.reduce((acc, v) => acc + v, 0) / attemptsCount,
            )
          : null;
      const pg = t.passingScore ?? 311;
      const passedCount = validScores.filter((s) => s >= pg).length;
      const passRatePct =
        attemptsCount > 0 ? Math.round((passedCount / attemptsCount) * 100) : null;

      return {
        id: t.id,
        slug: t.slug,
        title: t.title,
        category: t.category ?? "SKD CAT",
        isPublished: t.isPublished,
        questionCount: t._count.questions,
        attemptsCount,
        avgScore,
        passRatePct,
      };
    })
    .sort((a, b) => b.attemptsCount - a.attemptsCount)
    .slice(0, 5);

  const readersSetByModule = new Map<string, Set<string>>();
  for (const log of moduleStudiedLogs) {
    if (!log.targetId || !log.actorId) continue;
    let set = readersSetByModule.get(log.targetId);
    if (!set) {
      set = new Set<string>();
      readersSetByModule.set(log.targetId, set);
    }
    set.add(log.actorId);
  }

  const topModules: AdminModulePerformanceItem[] = allModules
    .map((m) => {
      if (!m.isPublished) {
        draftContents.push({
          id: m.id,
          type: "MODULE",
          slug: m.slug,
          title: m.title,
          category: m.category ?? "MODUL",
          itemCountLabel: `${m._count.chapters} Bab`,
        });
      }

      return {
        id: m.id,
        slug: m.slug,
        title: m.title,
        category: m.category ?? "MODUL",
        isPublished: m.isPublished,
        chapterCount: m._count.chapters,
        readersCount: readersSetByModule.get(m.id)?.size ?? 0,
      };
    })
    .sort((a, b) => b.readersCount - a.readersCount)
    .slice(0, 5);

  // Susun array rekaman harian urut kronologis untuk Stockbit Chart
  const dailyTrends: AdminDailyTrendPoint[] = Array.from(dailyMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([dateKey, vals]) => {
      const [y, m, d] = dateKey.split("-").map(Number);
      const dayDate = new Date(y, (m || 1) - 1, d || 1);
      return {
        dateKey,
        labelShort: dayDate.toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "short",
        }),
        labelFull: dayDate.toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "long",
          year: "numeric",
        }),
        revenue: vals.revenue,
        paidOrdersCount: vals.paidOrdersCount,
        newUsersCount: vals.newUsersCount,
        newProCount: vals.newProCount,
        tryoutAttemptsCount: vals.tryoutAttemptsCount,
      };
    });

  const platformStartDateKey = formatLocalDayKey(new Date(earliestMs));

  // 6. Aktivitas Terbaru Platform
  const feedCandidates: AdminActivityFeedItem[] = [];

  for (const log of recentAuditLogs) {
    const meta = (log.meta ?? {}) as Record<string, unknown>;
    const actorLabel = log.actor?.name || log.actor?.email || "Peserta";
    const tsIso = log.createdAt.toISOString();

    if (log.action === "ORDER_CHECKOUT_CREATED") {
      feedCandidates.push({
        id: `audit-${log.id}`,
        kind: "ORDER_CHECKOUT",
        title: `${actorLabel} membuat pesanan baru #${String(meta.invoiceNo || "")}`,
        subtitle: `Paket ${String(meta.planName || "Pro")} • ${formatExactRupiah(Number(meta.totalAmount || 0))}`,
        timestampIso: tsIso,
        href: "/dashboard/billing",
      });
    } else if (log.action === "ORDER_APPROVED") {
      feedCandidates.push({
        id: `audit-${log.id}`,
        kind: "ORDER_APPROVED",
        title: `Pembayaran #${String(meta.invoiceNo || "")} disetujui (LUNAS)`,
        subtitle: `${String(meta.userEmail || "")} • Paket ${String(meta.planName || "Pro")}`,
        timestampIso: tsIso,
        href: "/dashboard/billing",
      });
    } else if (log.action === "ORDER_REJECTED") {
      feedCandidates.push({
        id: `audit-${log.id}`,
        kind: "ORDER_REJECTED",
        title: `Bukti bayar #${String(meta.invoiceNo || "")} ditolak`,
        subtitle: `Alasan: ${String(meta.reason || "-")}`,
        timestampIso: tsIso,
        href: "/dashboard/billing",
      });
    } else if (log.action === "ORDER_CANCELLED_BY_USER") {
      feedCandidates.push({
        id: `audit-${log.id}`,
        kind: "ORDER_CANCELLED",
        title: `${actorLabel} membatalkan pesanan #${String(meta.invoiceNo || "")}`,
        subtitle: "Pesanan dibatalkan sebelum pembayaran diverifikasi",
        timestampIso: tsIso,
        href: "/dashboard/billing",
      });
    } else if (log.action === "PLAN_GRANTED_BY_ADMIN") {
      feedCandidates.push({
        id: `audit-${log.id}`,
        kind: "PLAN_GRANTED",
        title: `Aktivasi langsung paket ${String(meta.planName || "Pro")}`,
        subtitle: `Penerima: ${String(meta.email || "-")}`,
        timestampIso: tsIso,
        href: "/dashboard/users",
      });
    } else if (
      log.action === "MODULE_STUDIED" &&
      log.actor?.role === "PARTICIPANT"
    ) {
      feedCandidates.push({
        id: `audit-${log.id}`,
        kind: "MODULE_STUDIED",
        title: `${actorLabel} mempelajari modul`,
        subtitle: String(meta.title || "Modul Materi"),
        timestampIso: tsIso,
        href: meta.slug
          ? `/dashboard/modules/${String(meta.slug)}`
          : "/dashboard/modules",
      });
    }
  }

  for (const att of recentFinishedAttempts) {
    if (!att.finishedAt) continue;
    const scoreNum = Math.round(Number(att.score ?? 0));
    const pg = att.tryout.passingScore ?? 311;
    const passedText = scoreNum >= pg ? "Lulus PG" : "Belum PG";
    feedCandidates.push({
      id: `att-${att.id}`,
      kind: "TRYOUT_FINISHED",
      title: `${att.user.name || att.user.email} menyelesaikan tryout`,
      subtitle: `${att.tryout.title} • Skor ${scoreNum} (${passedText})`,
      timestampIso: att.finishedAt.toISOString(),
      href: `/dashboard/tryouts/${att.tryout.slug}`,
    });
  }

  for (const newUser of allParticipants.slice(0, 6)) {
    feedCandidates.push({
      id: `usr-${newUser.id}`,
      kind: "USER_REGISTERED",
      title: `Peserta baru terdaftar: ${newUser.name || "Peserta"}`,
      subtitle: newUser.email,
      timestampIso: newUser.createdAt.toISOString(),
      href: "/dashboard/users",
    });
  }

  const recentActivities = feedCandidates
    .sort(
      (a, b) =>
        new Date(b.timestampIso).getTime() - new Date(a.timestampIso).getTime(),
    )
    .slice(0, 8);

  return {
    bannerSlides: dbBanners,
    landingConfig,
    actionQueue: {
      waitingVerificationCount,
      unreadParticipantChatsCount,
      expiringSoonOrdersCount,
      lockedOrBannedUsersCount,
      totalTasksCount,
    },
    kpi: {
      thisMonthRevenue,
      lastMonthRevenue,
      revenueGrowthPct,
      totalAllTimeRevenue,
      thisMonthPaidCount,
      activeProMembersCount,
      totalParticipantsCount,
      newParticipants7d,
      newParticipants30d,
      conversionRatePct,
      everProParticipantsCount,
    },
    dailyTrends,
    platformStartDateKey,
    expiringSubscriptions,
    topTryouts,
    topModules,
    draftContents,
    recentActivities,
  };
}
