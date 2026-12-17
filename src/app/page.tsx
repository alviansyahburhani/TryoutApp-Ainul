import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import {
  getLandingHeroConfig,
  getLandingHowItWorksConfig,
  getLandingGalleryConfig,
  getLandingFaqConfig,
} from "@/app/actions/landing-actions";
import { LandingNavbar } from "@/components/landing/landing-navbar";
import { LandingHero } from "@/components/landing/landing-hero";
import { LandingSubjectsStrip } from "@/components/landing/landing-subjects-strip";
import { LandingStatsSection } from "@/components/landing/landing-stats-section";
import { LandingFeaturesSlider } from "@/components/landing/landing-features-slider";
import { LandingHowItWorksSection } from "@/components/landing/landing-how-it-works";
import {
  LandingPricingSection,
  type LandingPricingPlanItem,
} from "@/components/landing/landing-pricing-section";
import { LandingGallerySection } from "@/components/landing/landing-gallery-section";
import { LandingFaqSection } from "@/components/landing/landing-faq-section";
import { LandingFooter } from "@/components/landing/landing-footer";

export const metadata: Metadata = {
  title: "ABDI Institute — Persiapan SKD Kedinasan, CPNS & UTBK Terpadu",
  description:
    "Platform belajar modul materi PDF, simulasi ujian CAT berstandar resmi, dan bimbingan mentor langsung bersama ABDI Institute.",
};

export const dynamic = "force-dynamic";

export default async function LandingHomePage() {
  const [
    landingConfig,
    howItWorksConfig,
    galleryConfig,
    faqConfig,
    dbPlans,
    dbModulesCount,
    dbChaptersCount,
    dbTryoutsCount,
    dbQuestionsCount,
    dbParticipantsCount,
    latestBanner,
  ] = await Promise.all([
    getLandingHeroConfig(),
    getLandingHowItWorksConfig(),
    getLandingGalleryConfig(),
    getLandingFaqConfig(),
    prisma.plan.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { price: "asc" }],
      include: {
        items: {
          select: { moduleId: true, tryoutId: true },
        },
        _count: {
          select: { orders: true, subscriptions: true },
        },
      },
    }),
    prisma.module.count({ where: { isPublished: true } }),
    prisma.moduleChapter.count({
      where: { isPublished: true, module: { isPublished: true } },
    }),
    prisma.tryout.count({ where: { isPublished: true } }),
    prisma.question.count({ where: { tryout: { isPublished: true } } }),
    prisma.user.count({ where: { role: "PARTICIPANT", isBanned: false } }),
    prisma.dashboardBanner
      .findFirst({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        select: { heading: true },
      })
      .catch(() => null),
  ]);

  const announcementText = landingConfig.isCustomAnnouncement
    ? landingConfig.announcementText
    : latestBanner?.heading || landingConfig.announcementText;

  const resolvedStats = {
    modulesCount: landingConfig.statsOverride.modulesCount ?? dbModulesCount,
    tryoutsCount: landingConfig.statsOverride.tryoutsCount ?? dbTryoutsCount,
    questionsCount:
      landingConfig.statsOverride.questionsCount ?? dbQuestionsCount,
    participantsCount:
      landingConfig.statsOverride.participantsCount ?? dbParticipantsCount,
    chaptersCount: dbChaptersCount,
  };

  const pricingPlans: LandingPricingPlanItem[] = dbPlans.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description ?? "",
    price: p.price,
    durationDays: p.durationDays,
    coversAll: p.coversAll,
    modulesIncluded: p.items.filter((it) => Boolean(it.moduleId)).length,
    tryoutsIncluded: p.items.filter((it) => Boolean(it.tryoutId)).length,
    popularityCount: p._count.subscriptions + p._count.orders,
  }));

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <LandingNavbar announcementText={announcementText} />

      <main id="main-content">
        <LandingHero
          heroImageUrl={landingConfig.imageUrl}
          heroText={landingConfig.heroText}
        />

        <LandingSubjectsStrip />

        <LandingStatsSection stats={resolvedStats} />

        <LandingFeaturesSlider />

        <LandingHowItWorksSection config={howItWorksConfig} />

        <LandingPricingSection plans={pricingPlans} />

        <LandingGallerySection config={galleryConfig} />

        <LandingFaqSection config={faqConfig} />
      </main>

      <LandingFooter />
    </div>
  );
}
