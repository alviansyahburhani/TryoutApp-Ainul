import { requireAuthUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { getModuleAuthorMap } from "@/app/actions/module-actions";
import { getTryoutExtraMetaMap } from "@/app/actions/tryout-actions";
import {
  DashboardHeroBanner,
  type BannerSlideItem,
} from "@/components/dashboard/hero-banner";
import {
  ModuleCardsSection,
  type ModuleCardItem,
} from "@/components/dashboard/module-cards-section";
import {
  TryoutCardsSection,
  type TryoutCardItem,
} from "@/components/dashboard/tryout-cards-section";
import { CircularStatsGrid } from "@/components/dashboard/circular-stats-grid";
import { StatisticsChartCard } from "@/components/dashboard/statistics-chart-card";
import { UpgradeProCard } from "@/components/dashboard/upgrade-pro-card";

const PREVIEW_BANNERS: BannerSlideItem[] = [
  {
    id: "default-banner-1",
    heading: "Batch Intensif SKD Kedinasan & Tryout CAT Resmi Dibuka!",
    description:
      "Persiapkan dirimu dengan modul materi terbaru dan bimbingan eksklusif bersama mentor alumni kedinasan.",
    buttonText: "Continue Learning",
    buttonLink: "/dashboard/modules",
    imageUrl:
      "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "default-banner-2",
    heading: "Simulasi Tryout Akbar Nasional dengan Analisis Skor Real-Time",
    description:
      "Uji kesiapan TWK, TIU, dan TKP kamu menggunakan sistem timer CAT dan pembahasan lengkap setiap soal.",
    buttonText: "Mulai Tryout",
    buttonLink: "/dashboard/tryouts",
    imageUrl:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80",
  },
];

export default async function DashboardOverviewPage() {
  const user = await requireAuthUser();
  const isAdmin = user.role === "ADMIN";

  const [
    modules,
    tryouts,
    userAttempts,
    pendingOrderCount,
    dbBanners,
    totalModuleCount,
    totalTryoutCount,
    studiedModuleLogs,
    moduleAuthorMap,
    tryoutExtraMetaMap,
  ] = await Promise.all([
    prisma.module.findMany({
      where: isAdmin ? {} : { isPublished: true },
      orderBy: { sortOrder: "asc" },
      take: 3,
      include: {
        _count: { select: { chapters: true } },
      },
    }),
    prisma.tryout.findMany({
      where: isAdmin ? {} : { isPublished: true },
      orderBy: { sortOrder: "asc" },
      take: 2,
      include: {
        _count: { select: { questions: true, attempts: true } },
      },
    }),
    prisma.tryoutAttempt.findMany({
      where: { userId: user.id },
      orderBy: { startedAt: "desc" },
      take: 7,
      select: {
        id: true,
        status: true,
        score: true,
        startedAt: true,
      },
    }),
    isAdmin
      ? prisma.order.count({ where: { status: "WAITING_VERIFICATION" } })
      : Promise.resolve(0),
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
      where: isAdmin ? {} : { isPublished: true },
    }),
    prisma.tryout.count({
      where: isAdmin ? {} : { isPublished: true },
    }),
    prisma.auditLog.findMany({
      where: {
        actorId: user.id,
        action: "MODULE_STUDIED",
        targetType: "Module",
      },
      select: { targetId: true },
    }),
    getModuleAuthorMap(),
    getTryoutExtraMetaMap(),
  ]);

  const bannerSlides = dbBanners.length > 0 ? dbBanners : PREVIEW_BANNERS;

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
    authorName: moduleAuthorMap.get(m.id) ?? "Tim Mentor Alumni",
    description:
      m.description ??
      "Pelajari konsep inti, rumus cepat, dan rangkuman materi terkurasi beserta latihan soal per bab.",
    coverUrl: m.coverUrl ?? null,
    chapterCount: m._count.chapters,
    freeLimit: m.freeChapterLimit,
    themeIdx: idx % 3,
  }));

  const displayTryouts: TryoutCardItem[] = tryouts.map((t, idx) => {
    const extra = tryoutExtraMetaMap.get(t.id);
    return {
      id: t.id,
      slug: t.slug,
      title: t.title,
      category: t.category ?? "SKD CAT",
      authorName: extra?.authorName ?? "Tim Mentor Alumni",
      description:
        t.description ??
        "Simulasi CAT dengan sistem timer waktu nyata, bobot penilaian resmi, dan pembahasan lengkap.",
      coverUrl: extra?.coverUrl ?? null,
      questionCount: t._count.questions,
      durationMinutes: t.durationMinutes,
      freeQuestionLimit: t.freeQuestionLimit ?? 5,
      themeIdx: idx % 3,
    };
  });

  const statsProps = {
    completedTryouts: completedAttempts.length,
    totalTryouts: totalTryoutCount,
    studiedModules: Math.min(studiedModulesCount, totalModuleCount),
    totalModules: totalModuleCount,
    bestScore,
    accessStatusLabel: user.isPremium
      ? user.activeSubscription
        ? "Pro"
        : "Admin"
      : "Free",
    isPremium: user.isPremium,
  };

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
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Kolom Kiri (8/12 di zoom 100% laptop): Hero Banner + (CircularStats saat layar diperkecil) + Modul + Tryout */}
      <div className="space-y-6 lg:col-span-8">
        <DashboardHeroBanner slides={bannerSlides} isAdmin={isAdmin} />

        {/* Saat layar diperkecil (< lg), 4 kartu statistik ini muncul tepat di bawah Hero Banner */}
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
          isAdmin={isAdmin}
        />
      </div>

      {/* Kolom Kanan (4/12 di zoom 100% laptop): 4 Ring Stats + Grafik Your Statistics + Card Upgrade to Pro */}
      <div className="space-y-5 lg:col-span-4">
        {/* Saat ukuran normal 100% (lg ke atas), 4 kartu statistik berada di kanan atas sesuai referensi */}
        <div className="hidden lg:block">
          <CircularStatsGrid {...statsProps} />
        </div>

        <StatisticsChartCard />

        <UpgradeProCard
          isAdmin={isAdmin}
          isPremium={user.isPremium}
          pendingOrderCount={pendingOrderCount}
          activeSubscription={activeSubscriptionInfo}
        />
      </div>
    </div>
  );
}
