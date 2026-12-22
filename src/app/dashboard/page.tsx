import { requireAuthUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { loadAdminDashboardFullData } from "@/lib/admin-dashboard-data";
import { loadUserCompletedTryoutMap } from "@/lib/tryout-review-data";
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
import {
  DashboardParticipantLeaderboardSection,
  type DashboardLeaderboardTryoutOption,
} from "@/components/leaderboard/participant-leaderboard-view";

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
    allPublishedTryouts,
    userAttempts,
    dbBanners,
    totalModuleCount,
    totalTryoutCount,
    studiedModuleLogs,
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
        _count: { select: { questions: true, attempts: true } },
      },
    }),
    prisma.tryout.findMany({
      where: { isPublished: true },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        slug: true,
        title: true,
        category: true,
      },
    }),
    prisma.tryoutAttempt.findMany({
      where: { userId: user.id },
      orderBy: { startedAt: "desc" },
      select: {
        id: true,
        tryoutId: true,
        status: true,
        score: true,
        correctCount: true,
        wrongCount: true,
        emptyCount: true,
        startedAt: true,
        finishedAt: true,
        _count: { select: { answers: true } },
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

  const completedTryoutMap = await loadUserCompletedTryoutMap(
    user.id,
    tryouts.map((t) => t.id),
  );

  const displayTryouts: TryoutCardItem[] = tryouts.map((t, idx) => {
    const completion = completedTryoutMap.get(t.id);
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
      freeQuestionLimit: t.freeQuestionLimit ?? 5,
      themeIdx: idx % 3,
      hasFinishedAttempt: completion?.hasFinishedAttempt ?? false,
      lastScore: completion?.lastScore ?? null,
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

  const submittedUserAttempts = completedAttempts.filter(
    (a) =>
      a._count.answers > 0 ||
      a.correctCount + a.wrongCount + a.emptyCount > 0,
  );
  const attemptedTryoutIds = new Set(
    submittedUserAttempts.map((a) => a.tryoutId),
  );
  const publishedIdSet = new Set(allPublishedTryouts.map((t) => t.id));
  const latestAttemptedPublishedId =
    submittedUserAttempts.find((a) => publishedIdSet.has(a.tryoutId))
      ?.tryoutId ?? null;

  const leaderboardTryoutOptions: DashboardLeaderboardTryoutOption[] =
    allPublishedTryouts.map((t) => ({
      id: t.id,
      slug: t.slug,
      title: t.title,
      category: t.category ?? "SKD CAT",
      hasAttempted: attemptedTryoutIds.has(t.id),
    }));

  const defaultLeaderboardTryoutId =
    latestAttemptedPublishedId ?? leaderboardTryoutOptions[0]?.id ?? "";

  return (
    <div className="min-w-0 grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="min-w-0 space-y-6 lg:col-span-8">
        <DashboardHeroBanner slides={bannerSlides} isAdmin={false} />

        {leaderboardTryoutOptions.length > 0 && defaultLeaderboardTryoutId && (
          <DashboardParticipantLeaderboardSection
            tryoutOptions={leaderboardTryoutOptions}
            defaultTryoutId={defaultLeaderboardTryoutId}
          />
        )}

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
