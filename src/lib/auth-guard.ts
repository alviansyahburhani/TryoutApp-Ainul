import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  isProSubscriptionRecord,
  type UnlockedTryoutAccessInfo,
} from "@/lib/subscription-access";

/**
 * Mengambil data user yang sedang login dari database beserta 2 kunci hak akses terpisah:
 * 1) `isPremium`: HANYA true untuk ADMIN atau pemilik Paket Pro Penuh (`coversAll: true`).
 * 2) `unlockedTryoutIds`: Daftar ID Tryout yang dibuka lewat Paket Gratis Bersyarat (`coversAll: false`),
 *    tanpa membuka Modul Materi PDF maupun Tryout VIP lainnya.
 */
export async function requireAuthUser() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const now = new Date();
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      isBanned: true,
      gender: true,
      whatsapp: true,
      domicile: true,
      institution: true,
      profileCompletedAt: true,
      subscriptions: {
        where: {
          status: "ACTIVE",
          startsAt: { lte: now },
          endsAt: { gt: now },
        },
        orderBy: { endsAt: "desc" },
        select: {
          id: true,
          planId: true,
          orderId: true,
          startsAt: true,
          endsAt: true,
          planName: true,
          planDurationDays: true,
          planCoversAll: true,
          unlockedTryoutIds: true,
          order: {
            select: { totalAmount: true },
          },
          plan: {
            select: {
              id: true,
              name: true,
              durationDays: true,
              coversAll: true,
              items: {
                where: { tryoutId: { not: null } },
                select: { tryoutId: true },
              },
            },
          },
        },
      },
      _count: {
        select: {
          attempts: true,
        },
      },
    },
  });

  if (!user || user.isBanned) {
    redirect("/login");
  }

  const proSubscriptions = user.subscriptions.filter((sub) =>
    isProSubscriptionRecord(sub),
  );
  const scopedFreeSubscriptions = user.subscriptions.filter(
    (sub) => sub.plan?.coversAll === false || sub.planCoversAll === false,
  );

  const rawActiveSub = proSubscriptions[0] ?? null;
  const activeSubscription = rawActiveSub
    ? {
        id: rawActiveSub.id,
        startsAt: rawActiveSub.startsAt,
        endsAt: rawActiveSub.endsAt,
        plan: {
          name:
            rawActiveSub.plan?.name ??
            rawActiveSub.planName ??
            "Paket Premium",
          durationDays:
            rawActiveSub.plan?.durationDays ??
            rawActiveSub.planDurationDays ??
            30,
        },
      }
    : null;

  const unlockedTryoutIdSet = new Set<string>();
  const unlockedTryoutAccess: Record<string, UnlockedTryoutAccessInfo> = {};

  for (const sub of scopedFreeSubscriptions) {
    const planLabel =
      sub.plan?.name || sub.planName || "Akses Tryout Gratis";
    const resolvedPlanId = sub.plan?.id ?? sub.planId ?? sub.id;
    const endsAtIso = sub.endsAt.toISOString();

    const tryoutIdsForSub = new Set<string>(sub.unlockedTryoutIds ?? []);
    for (const item of sub.plan?.items ?? []) {
      if (item.tryoutId) {
        tryoutIdsForSub.add(item.tryoutId);
      }
    }

    for (const tryoutId of tryoutIdsForSub) {
      unlockedTryoutIdSet.add(tryoutId);
      const prev = unlockedTryoutAccess[tryoutId];
      if (!prev || endsAtIso > prev.endsAtIso) {
        unlockedTryoutAccess[tryoutId] = {
          planId: resolvedPlanId,
          planName: planLabel,
          endsAtIso,
        };
      }
    }
  }

  return {
    ...user,
    activeSubscription,
    isPremium: user.role === "ADMIN" || proSubscriptions.length > 0,
    unlockedTryoutIds: Array.from(unlockedTryoutIdSet),
    unlockedTryoutAccess,
  };
}

/**
 * Guard khusus halaman atau Server Action yang hanya boleh diakses oleh ADMIN.
 */
export async function requireAdminUser() {
  const user = await requireAuthUser();
  if (user.role !== "ADMIN") {
    redirect("/dashboard");
  }
  return user;
}
