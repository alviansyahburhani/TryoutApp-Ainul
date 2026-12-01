import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { signOut } from "@/auth";
import { requireAuthUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { DashboardShell } from "@/components/dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireAuthUser();

  // Peserta baru yang belum menyelesaikan onboarding diarahkan otomatis ke /onboarding
  if (user.role === "PARTICIPANT" && !user.profileCompletedAt) {
    redirect("/onboarding");
  }

  // Hitung badge untuk Admin / Peserta + ambil daftar kategori Modul & Tryout untuk filter detail di Topbar
  const [
    pendingOrdersCount,
    unreadChatsCount,
    dbModuleCats,
    dbTryoutCats,
  ] = await Promise.all([
    user.role === "ADMIN"
      ? prisma.order.count({ where: { status: "WAITING_VERIFICATION" } })
      : Promise.resolve(0),
    prisma.message.count({
      where:
        user.role === "ADMIN"
          ? {
              readAt: null,
              sender: { role: "PARTICIPANT" },
            }
          : {
              readAt: null,
              conversation: { userId: user.id },
              sender: { role: "ADMIN" },
            },
    }),
    prisma.module.findMany({
      where: user.role === "ADMIN" ? {} : { isPublished: true },
      select: { category: true },
      distinct: ["category"],
    }),
    prisma.tryout.findMany({
      where: user.role === "ADMIN" ? {} : { isPublished: true },
      select: { category: true },
      distinct: ["category"],
    }),
  ]);

  const defaultCategories = ["TWK", "TIU", "TKP", "SKD"];
  const moduleCategories = Array.from(
    new Set([
      ...defaultCategories,
      ...dbModuleCats
        .map((m) => (m.category ?? "").trim().toUpperCase())
        .filter(Boolean),
    ]),
  );
  const tryoutCategories = Array.from(
    new Set([
      ...defaultCategories,
      ...dbTryoutCats
        .map((t) => (t.category ?? "").trim().toUpperCase())
        .filter(Boolean),
    ]),
  );

  const subscriptionDaysLeft = user.activeSubscription
    ? Math.max(
        0,
        Math.ceil(
          (user.activeSubscription.endsAt.getTime() - Date.now()) /
            (1000 * 60 * 60 * 24),
        ),
      )
    : null;

  return (
    <DashboardShell
      user={{
        id: user.id,
        name: user.name ?? "Peserta",
        email: user.email,
        role: user.role,
        isPremium: user.isPremium,
        institution: user.institution ?? null,
        domicile: user.domicile ?? null,
        planName: user.activeSubscription?.plan.name ?? null,
        planDurationDays: user.activeSubscription?.plan.durationDays ?? null,
        subscriptionStartsAt:
          user.activeSubscription?.startsAt.toISOString() ?? null,
        subscriptionEndsAt:
          user.activeSubscription?.endsAt.toISOString() ?? null,
        subscriptionDaysLeft,
        attemptCount: user._count.attempts,
        pendingOrdersCount,
        unreadChatsCount,
        moduleCategories,
        tryoutCategories,
      }}
      logoutAction={async () => {
        "use server";
        await signOut({ redirectTo: "/login" });
      }}
    >
      {children}
    </DashboardShell>
  );
}
