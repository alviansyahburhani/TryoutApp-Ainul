import type { ReactNode } from "react";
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

  // Hitung badge real-time untuk Admin / Peserta
  const [pendingOrdersCount, unreadChatsCount] = await Promise.all([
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
  ]);

  const nowMs = new Date().getTime();
  const subscriptionDaysLeft = user.activeSubscription
    ? Math.max(
        0,
        Math.ceil(
          (user.activeSubscription.endsAt.getTime() - nowMs) /
            (1000 * 60 * 60 * 24),
        ),
      )
    : null;

  const isProfileComplete = Boolean(
    user.profileCompletedAt && user.whatsapp && user.domicile,
  );

  return (
    <DashboardShell
      user={{
        id: user.id,
        name: user.name ?? "Peserta",
        email: user.email,
        role: user.role,
        isPremium: user.isPremium,
        isProfileComplete,
        gender: user.gender ?? null,
        whatsapp: user.whatsapp ?? null,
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
