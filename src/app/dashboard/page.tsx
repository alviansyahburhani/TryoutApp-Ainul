import { requireAuthUser } from "@/lib/auth-guard";
import { formatBriefDateId } from "@/lib/billing-domain";
import { prisma } from "@/lib/prisma";
import { loadAdminDashboardFullData } from "@/lib/admin-dashboard-data";
import {
  DashboardHeroBanner,
  type BannerSlideItem,
} from "@/components/dashboard/hero-banner";
import { AdminDashboardOverview } from "@/components/dashboard/admin/admin-dashboard-overview";
import {
  ModuleCardsSection,
  type ModuleCardItem,
} from "@/components/dashboard/module-cards-section";
import {
  TryoutCardsSection,
  type TryoutCardItem,
} from "@/components/dashboard/tryout-cards-section";
import { CircularStatsGrid } from "@/components/dashboard/circular-stats-grid";
import {
  StatisticsChartCard,
  type ParticipantDailyProgressPoint,
  type ParticipantTryoutScorePoint,
} from "@/components/dashboard/statistics-chart-card";
import { UpgradeProCard } from "@/components/dashboard/upgrade-pro-card";

export default async function DashboardOverviewPage() {
  const user = await requireAuthUser();

  // ==================== 1. DASHBOARD KHUSUS ADMIN (PUSAT KENDALI PLATFORM) ====================
  if (user.role === "ADMIN") {
    const adminData = await loadAdminDashboardFullData();
    return <AdminDashboardOverview data={adminData} />;
  }

  // ==================== 2. DASHBOARD PESERTA ( TETAP UTUH SEPERTI SEBELUMNYA ) ====================
  const [
    modules,
    tryouts,
    userAttempts,
    dbBanners,
    totalModuleCount,
    totalTryoutCount,
    studiedModuleLogs,
    waitingFreeOrders,
  ] = await Promise.all([
    prisma.module.findMany({
      where: { isPublished: true },
      orderBy: { sortOrder: "asc" },
      take: 3,
      include: {
        _count: { select: { chapters: true } },
      },
    }),
    prisma.tryout.findMany({
      where: { isPublished: true },
      orderBy: { sortOrder: "asc" },
      take: 2,
      include: {
        planItems: {
          where: { plan: { coversAll: false } },
          select: {
            plan: {
              select: {
                id: true,
                name: true,
                isActive: true,
                durationDays: true,
                requirementsText: true,
                items: {
                  select: {
                    tryout: { select: { title: true, isPublished: true } },
                  },
                },
              },
            },
          },
        },
        _count: { select: { questions: true, attempts: true } },
      },
    }),
    prisma.tryoutAttempt.findMany({
      where: { userId: user.id },
      orderBy: { startedAt: "desc" },
      select: {
        id: true,
        status: true,
        score: true,
        startedAt: true,
        finishedAt: true,
        tryout: {
          select: {
            title: true,
            passingScore: true,
          },
        },
      },
    }),
    (prisma as unknown as {
      dashboardBanner?: {
        findMany: (args: unknown) => Promise<BannerSlideItem[]>;
      };
    }).dashboardBanner
      ?.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      })
      .catch(() => [] as BannerSlideItem[]) ??
      Promise.resolve([] as BannerSlideItem[]),
    prisma.module.count({
      where: { isPublished: true },
    }),
    prisma.tryout.count({
      where: { isPublished: true },
    }),
    prisma.auditLog.findMany({
      where: {
        actorId: user.id,
        action: "MODULE_STUDIED",
        targetType: "Module",
      },
      select: { targetId: true, createdAt: true },
    }),
    prisma.order.findMany({
      where: {
        userId: user.id,
        totalAmount: 0,
        status: { in: ["WAITING_VERIFICATION", "REJECTED"] },
        planId: { not: null },
      },
      orderBy: { createdAt: "desc" },
      select: { planId: true, status: true, rejectReason: true },
    }),
  ]);

  const bannerSlides = dbBanners;

  const completedAttempts = userAttempts.filter((a) => a.status === "FINISHED");
  const studiedModulesCount = new Set(
    studiedModuleLogs.map((l) => l.targetId).filter(Boolean),
  ).size;

  const bestScore =
    completedAttempts.length > 0
      ? Math.round(
          Math.max(...completedAttempts.map((a) => Number(a.score ?? 0))),
        )
      : 0;

  const displayModules: ModuleCardItem[] = modules.map((m, idx) => ({
    id: m.id,
    slug: m.slug,
    title: m.title,
    category: m.category ?? "MODUL KEDINASAN",
    authorName: m.authorName?.trim() || "Tim Mentor Alumni",
    description:
      m.description ??
      "Pelajari konsep inti, rumus cepat, dan rangkuman materi terkurasi beserta latihan soal per bab.",
    coverUrl: m.coverUrl ?? null,
    chapterCount: m._count.chapters,
    freeLimit: m.freeChapterLimit,
    themeIdx: idx % 3,
  }));

  const latestFreeOrderByPlan = new Map<
    string,
    { status: string; rejectReason: string | null }
  >();
  for (const ord of waitingFreeOrders) {
    if (ord.planId && !latestFreeOrderByPlan.has(ord.planId)) {
      latestFreeOrderByPlan.set(ord.planId, {
        status: ord.status,
        rejectReason: ord.rejectReason,
      });
    }
  }
  const waitingFreePlanSet = new Set(
    Array.from(latestFreeOrderByPlan.entries())
      .filter(([, val]) => val.status === "WAITING_VERIFICATION")
      .map(([planId]) => planId),
  );

  const displayTryouts: TryoutCardItem[] = tryouts.map((t, idx) => {
    const activeFreePlan =
      t.planItems.find((it) => it.plan.isActive)?.plan ?? null;
    const anyFreePlan = activeFreePlan ?? t.planItems[0]?.plan ?? null;
    const activeFreeInfo = user.unlockedTryoutAccess[t.id] ?? null;
    const isWaitingForAnyPlan = Boolean(
      anyFreePlan && waitingFreePlanSet.has(anyFreePlan.id),
    );
    const visibleFreePlan =
      activeFreePlan ?? (isWaitingForAnyPlan ? anyFreePlan : null);
    let freeAccessStatus: TryoutCardItem["freeAccessStatus"] = null;

    if (visibleFreePlan || activeFreeInfo) {
      if (user.isPremium) {
        freeAccessStatus = "PRO";
      } else if (activeFreeInfo) {
        freeAccessStatus = "ACTIVE";
      } else if (isWaitingForAnyPlan) {
        freeAccessStatus = "WAITING";
      } else if (activeFreePlan) {
        freeAccessStatus = "AVAILABLE";
      }
    }

    return {
      id: t.id,
      slug: t.slug,
      title: t.title,
      category: t.category ?? "SKD CAT",
      authorName: t.authorName?.trim() || "Tim Mentor Alumni",
      description:
        t.description ??
        "Simulasi CAT dengan sistem timer waktu nyata, bobot penilaian resmi, dan pembahasan lengkap.",
      coverUrl: t.coverUrl ?? null,
      questionCount: t._count.questions,
      durationMinutes: t.durationMinutes,
      freeQuestionLimit: anyFreePlan ? 0 : (t.freeQuestionLimit ?? 5),
      themeIdx: idx % 3,
      freePlanId: visibleFreePlan?.id ?? activeFreeInfo?.planId ?? null,
      freeAccessStatus,
      freeAccessEndsAtLabel: activeFreeInfo
        ? formatBriefDateId(new Date(activeFreeInfo.endsAtIso))
        : null,
      freeClaimInfo:
        visibleFreePlan &&
        (freeAccessStatus === "AVAILABLE" || freeAccessStatus === "WAITING")
          ? {
              planId: visibleFreePlan.id,
              planName: visibleFreePlan.name,
              durationDays: visibleFreePlan.durationDays,
              requirementsText: visibleFreePlan.requirementsText ?? "",
              tryoutTitles: visibleFreePlan.items
                .filter((it) => it.tryout?.isPublished)
                .map((it) => it.tryout?.title ?? "")
                .filter(Boolean),
              isWaitingVerification: freeAccessStatus === "WAITING",
              lastRejectedReason:
                latestFreeOrderByPlan.get(visibleFreePlan.id)?.status ===
                "REJECTED"
                  ? latestFreeOrderByPlan.get(visibleFreePlan.id)
                      ?.rejectReason ?? null
                  : null,
            }
          : null,
    };
  });

  const statsProps = {
    completedTryouts: completedAttempts.length,
    totalTryouts: totalTryoutCount,
    studiedModules: Math.min(studiedModulesCount, totalModuleCount),
    totalModules: totalModuleCount,
    bestScore,
    accessStatusLabel: user.isPremium ? "Pro" : "Free",
    isPremium: user.isPremium,
  };

  // Agregasi real 7 hari terakhir untuk grafik Progres Belajar Peserta
  const SHORT_DAYS_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const weeklyProgress: ParticipantDailyProgressPoint[] = Array.from(
    { length: 7 },
    (_, i) => {
      const dayDate = new Date(todayStart);
      dayDate.setDate(todayStart.getDate() - (6 - i));
      const key = formatLocalDateKey(dayDate);

      return {
        dateKey: key,
        dayShort: SHORT_DAYS_ID[dayDate.getDay()] ?? "-",
        dateFull: new Intl.DateTimeFormat("id-ID", {
          weekday: "short",
          day: "numeric",
          month: "short",
        }).format(dayDate),
        activitiesCount: 0,
        modulesReadCount: 0,
        tryoutsDoneCount: 0,
      };
    },
  );

  const progressMap = new Map(weeklyProgress.map((p) => [p.dateKey, p]));

  for (const log of studiedModuleLogs) {
    const bucket = progressMap.get(formatLocalDateKey(log.createdAt));
    if (bucket) {
      bucket.modulesReadCount += 1;
      bucket.activitiesCount += 1;
    }
  }

  for (const att of userAttempts) {
    const refDate = att.finishedAt ?? att.startedAt;
    const bucket = progressMap.get(formatLocalDateKey(refDate));
    if (bucket) {
      bucket.tryoutsDoneCount += 1;
      bucket.activitiesCount += 1;
    }
  }

  // Maksimal 7 riwayat skor Tryout selesai terbaru (urut kronologis kiri -> kanan)
  const chronologicalFinished = [...completedAttempts]
    .sort(
      (a, b) =>
        (a.finishedAt ?? a.startedAt).getTime() -
        (b.finishedAt ?? b.startedAt).getTime(),
    )
    .slice(-7);

  const recentScores: ParticipantTryoutScorePoint[] = chronologicalFinished.map(
    (att, idx) => ({
      attemptId: att.id,
      shortLabel: `#${idx + 1}`,
      tryoutTitle: att.tryout?.title ?? `Tryout #${idx + 1}`,
      dateLabel: new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
      }).format(att.finishedAt ?? att.startedAt),
      score: Math.round(Number(att.score ?? 0)),
      passingScore: att.tryout?.passingScore ?? null,
    }),
  );

  const activeSubscriptionInfo = user.activeSubscription
    ? {
        planName: user.activeSubscription.plan.name,
        durationDays: user.activeSubscription.plan.durationDays,
        startsAtIso: user.activeSubscription.startsAt.toISOString(),
        endsAtIso: user.activeSubscription.endsAt.toISOString(),
        daysLeft: Math.max(
          0,
          Math.ceil(
            (user.activeSubscription.endsAt.getTime() - Date.now()) /
              (1000 * 60 * 60 * 24),
          ),
        ),
      }
    : null;

  return (
    <div className="min-w-0 grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="min-w-0 space-y-6 lg:col-span-8">
        <DashboardHeroBanner slides={bannerSlides} isAdmin={false} />

        <div className="lg:hidden">
          <CircularStatsGrid {...statsProps} />
        </div>

        <ModuleCardsSection
          modules={displayModules}
          isPremium={user.isPremium}
        />

        <TryoutCardsSection
          tryouts={displayTryouts}
          isPremium={user.isPremium}
          isAdmin={false}
        />
      </div>

      <div className="min-w-0 space-y-5 lg:col-span-4">
        <div className="hidden lg:block">
          <CircularStatsGrid {...statsProps} />
        </div>

        <StatisticsChartCard
          weeklyProgress={weeklyProgress}
          recentScores={recentScores}
        />

        <UpgradeProCard
          isAdmin={false}
          isPremium={user.isPremium}
          pendingOrderCount={0}
          activeSubscription={activeSubscriptionInfo}
        />
      </div>
    </div>
  );
}

function formatLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
