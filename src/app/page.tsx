import type { Metadata } from "next";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getLandingHeroConfig } from "@/app/actions/landing-actions";
import { LandingNavbar } from "@/components/landing/landing-navbar";
import { LandingHero } from "@/components/landing/landing-hero";

export const metadata: Metadata = {
  title: "ABDI Institute — Persiapan SKD Kedinasan, CPNS & UTBK Terpadu",
  description:
    "Platform belajar modul materi PDF, simulasi ujian CAT berstandar resmi, dan bimbingan mentor langsung bersama ABDI Institute.",
};

export const dynamic = "force-dynamic";

export default async function LandingHomePage() {
  const [
    session,
    landingConfig,
    modulesCount,
    tryoutsCount,
    questionsCount,
    latestBanner,
  ] = await Promise.all([
    auth(),
    getLandingHeroConfig(),
    prisma.module.count({ where: { isPublished: true } }),
    prisma.tryout.count({ where: { isPublished: true } }),
    prisma.question.count({ where: { tryout: { isPublished: true } } }),
    prisma.dashboardBanner
      .findFirst({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        select: { heading: true },
      })
      .catch(() => null),
  ]);

  const isLoggedIn = Boolean(session?.user?.id);
  const isAdmin = session?.user?.role === "ADMIN";
  const announcementText = landingConfig.isCustomAnnouncement
    ? landingConfig.announcementText
    : latestBanner?.heading || landingConfig.announcementText;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      <LandingNavbar
        isLoggedIn={isLoggedIn}
        announcementText={announcementText}
      />

      <main id="main-content">
        <LandingHero
          isLoggedIn={isLoggedIn}
          isAdmin={isAdmin}
          heroImageUrl={landingConfig.imageUrl}
          announcementText={announcementText}
          stats={{
            modulesCount,
            tryoutsCount,
            questionsCount,
          }}
        />
      </main>
    </div>
  );
}
