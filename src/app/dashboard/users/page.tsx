import type { Metadata } from "next";
import { requireAdminUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { isProSubscriptionRecord } from "@/lib/subscription-access";
import {
  UsersManagementClient,
  type AdminManagedUserItem,
  type LatestActivityReason,
} from "@/components/users/users-management-client";

export const metadata: Metadata = {
  title: "Data Pengguna | Admin Dashboard",
  description:
    "Kelola seluruh data peserta dan administrator, pantau pembaruan biodata, login baru, serta status langganan Pro.",
};

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const admin = await requireAdminUser();
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const dbUsers = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      gender: true,
      whatsapp: true,
      domicile: true,
      institution: true,
      profileCompletedAt: true,
      isBanned: true,
      failedLoginAttempts: true,
      lockedUntil: true,
      passwordHash: true,
      lastLoginAt: true,
      createdAt: true,
      updatedAt: true,
      accounts: {
        select: { provider: true },
      },
      subscriptions: {
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          planId: true,
          orderId: true,
          status: true,
          startsAt: true,
          endsAt: true,
          createdAt: true,
          updatedAt: true,
          planName: true,
          planDurationDays: true,
          planCoversAll: true,
          plan: {
            select: { name: true, durationDays: true, coversAll: true },
          },
          grantedBy: {
            select: { name: true, email: true },
          },
          order: {
            select: { invoiceNo: true, userNote: true, totalAmount: true },
          },
        },
      },
      orders: {
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true,
          invoiceNo: true,
          baseAmount: true,
          totalAmount: true,
          status: true,
          userNote: true,
          rejectReason: true,
          proofUrl: true,
          proofUploadedAt: true,
          createdAt: true,
          verifiedAt: true,
          expiresAt: true,
          planId: true,
          planName: true,
          planDurationDays: true,
          plan: {
            select: { id: true, name: true, durationDays: true },
          },
          paymentMethod: {
            select: { name: true },
          },
          verifiedBy: {
            select: { name: true, email: true },
          },
          subscription: {
            select: { startsAt: true, endsAt: true },
          },
        },
      },
      attempts: {
        where: { status: "FINISHED" },
        orderBy: { finishedAt: "desc" },
        take: 20,
        select: {
          id: true,
          score: true,
          correctCount: true,
          wrongCount: true,
          emptyCount: true,
          startedAt: true,
          finishedAt: true,
          tryout: {
            select: {
              title: true,
              category: true,
              passingScore: true,
            },
          },
        },
      },
    },
  });

  const mappedUsers: AdminManagedUserItem[] = dbUsers.map((u) => {
    const activeSub =
      u.subscriptions.find(
        (s) =>
          s.status === "ACTIVE" &&
          s.endsAt > now &&
          isProSubscriptionRecord(s),
      ) ?? null;

    const latestSub =
      u.subscriptions.find((s) => isProSubscriptionRecord(s)) ?? null;
    const latestPaidOrder =
      u.orders.find(
        (o) => o.status === "PAID" && o.totalAmount > 0 && o.verifiedAt,
      ) ?? null;

    // Waktu terakhir upgrade / aktivasi Pro
    const proUpgradeMs = Math.max(
      latestSub ? latestSub.createdAt.getTime() : 0,
      latestPaidOrder?.verifiedAt ? latestPaidOrder.verifiedAt.getTime() : 0,
    );

    const createdMs = u.createdAt.getTime();
    const updatedMs = u.updatedAt.getTime();
    const loginMs = u.lastLoginAt ? u.lastLoginAt.getTime() : 0;
    const profileCompletedMs = u.profileCompletedAt
      ? u.profileCompletedAt.getTime()
      : 0;

    // Hitung waktu paling baru di antara:
    // 1) Upgrade Pro Baru, 2) Update Data Diri, 3) Login Baru, 4) Pendaftaran Akun Baru
    const candidates: { ms: number; reason: LatestActivityReason }[] = [
      { ms: createdMs, reason: "PENGGUNA_BARU" },
    ];

    if (loginMs > 0) {
      candidates.push({ ms: loginMs, reason: "LOGIN_BARU" });
    }

    // Jika updatedAt atau profileCompletedAt lebih baru > 10 detik dari createdAt (dan bukan semata karena update lastLoginAt)
    const isProfileUpdatedAfterCreation =
      updatedMs - createdMs > 10_000 && Math.abs(updatedMs - loginMs) > 5_000;
    if (isProfileUpdatedAfterCreation || profileCompletedMs > createdMs + 5_000) {
      candidates.push({
        ms: Math.max(updatedMs, profileCompletedMs),
        reason: "UPDATE_PROFIL",
      });
    }

    if (proUpgradeMs > 0) {
      // Beri prioritas label UPGRADE_PRO jika selisih dengan updatedAt sangat dekat (karena transaksi grant/approve ikut menyentuh updatedAt)
      candidates.push({ ms: proUpgradeMs + 1000, reason: "UPGRADE_PRO" });
    }

    candidates.sort((a, b) => b.ms - a.ms);
    const topActivity = candidates[0] ?? {
      ms: updatedMs,
      reason: "AKTIVITAS_TERAKHIR" as LatestActivityReason,
    };

    const realLatestMs =
      topActivity.reason === "UPGRADE_PRO" ? proUpgradeMs : topActivity.ms;

    // Statistik skor tryout peserta
    const scores = u.attempts.map((a) => Math.round(a.score ?? 0));
    const highestScore = scores.length > 0 ? Math.max(...scores) : null;
    const averageScore =
      scores.length > 0
        ? Math.round(scores.reduce((acc, s) => acc + s, 0) / scores.length)
        : null;

    const newestAttempt = u.attempts[0] ?? null;
    const latestPassed = newestAttempt
      ? newestAttempt.tryout.passingScore !== null
        ? (newestAttempt.score ?? 0) >= newestAttempt.tryout.passingScore
        : true
      : null;

    const isCurrentlyLocked = Boolean(u.lockedUntil && u.lockedUntil > now);

    const activeSubDaysLeft = activeSub
      ? Math.max(
          0,
          Math.ceil(
            (activeSub.endsAt.getTime() - now.getTime()) /
              (1000 * 60 * 60 * 24),
          ),
        )
      : null;

    return {
      id: u.id,
      name: u.name ?? "",
      email: u.email,
      image: u.image,
      role: u.role,
      gender: u.gender,
      whatsapp: u.whatsapp,
      domicile: u.domicile,
      institution: u.institution,
      profileCompletedAtIso: u.profileCompletedAt?.toISOString() ?? null,
      isBanned: u.isBanned,
      failedLoginAttempts: u.failedLoginAttempts,
      lockedUntilIso: u.lockedUntil?.toISOString() ?? null,
      isCurrentlyLocked,
      hasPassword: Boolean(u.passwordHash),
      oauthProviders: u.accounts.map((acc) => acc.provider),
      lastLoginAtIso: u.lastLoginAt?.toISOString() ?? null,
      createdAtIso: u.createdAt.toISOString(),
      updatedAtIso: u.updatedAt.toISOString(),
      isPremium: Boolean(activeSub),
      activePlanName: activeSub?.plan?.name ?? activeSub?.planName ?? null,
      activeSubStartsAtIso: activeSub?.startsAt.toISOString() ?? null,
      activeSubEndsAtIso: activeSub?.endsAt.toISOString() ?? null,
      activeSubDaysLeft,
      latestProActivatedAtIso:
        proUpgradeMs > 0 ? new Date(proUpgradeMs).toISOString() : null,
      totalFinishedAttempts: u.attempts.length,
      highestScore,
      averageScore,
      latestPassed,
      latestActivityMs: realLatestMs,
      latestActivityIso: new Date(realLatestMs).toISOString(),
      latestActivityReason: topActivity.reason,
      isRecent24h: now.getTime() - realLatestMs <= 24 * 60 * 60 * 1000,
      attemptsHistory: u.attempts.map((a) => ({
        id: a.id,
        tryoutTitle: a.tryout.title,
        tryoutCategory: a.tryout.category ?? "CAT",
        passingScore: a.tryout.passingScore,
        score: Math.round(a.score ?? 0),
        correctCount: a.correctCount,
        wrongCount: a.wrongCount,
        emptyCount: a.emptyCount,
        finishedAtIso: a.finishedAt?.toISOString() ?? null,
        startedAtIso: a.startedAt.toISOString(),
      })),
      subscriptionsHistory: u.subscriptions.map((s) => ({
        id: s.id,
        planName: s.plan?.name ?? s.planName ?? "Paket Premium",
        durationDays: s.plan?.durationDays ?? s.planDurationDays ?? 30,
        status: s.status,
        startsAtIso: s.startsAt.toISOString(),
        endsAtIso: s.endsAt.toISOString(),
        createdAtIso: s.createdAt.toISOString(),
        grantedByName: s.grantedBy?.name || s.grantedBy?.email || null,
        invoiceNo: s.order?.invoiceNo ?? null,
        orderNote: s.order?.userNote ?? null,
      })),
      ordersHistory: u.orders.map((o) => ({
        id: o.id,
        invoiceNo: o.invoiceNo,
        planId: o.plan?.id ?? o.planId ?? "",
        planName: o.plan?.name ?? o.planName ?? "Paket Premium",
        planDurationDays: o.plan?.durationDays ?? o.planDurationDays ?? 30,
        baseAmount: o.baseAmount,
        totalAmount: o.totalAmount,
        status: o.status,
        userNote: o.userNote,
        rejectReason: o.rejectReason,
        proofUrl: o.proofUrl,
        proofUploadedAtIso: o.proofUploadedAt?.toISOString() ?? null,
        paymentMethodName: o.paymentMethod?.name ?? null,
        verifiedByName: o.verifiedBy?.name || o.verifiedBy?.email || null,
        createdAtIso: o.createdAt.toISOString(),
        verifiedAtIso: o.verifiedAt?.toISOString() ?? null,
        expiresAtIso: o.expiresAt.toISOString(),
        subscriptionStartsAtIso: o.subscription?.startsAt.toISOString() ?? null,
        subscriptionEndsAtIso: o.subscription?.endsAt.toISOString() ?? null,
      })),
    };
  });

  // Urutkan default dari aktivitas paling baru di paling atas
  mappedUsers.sort((a, b) => b.latestActivityMs - a.latestActivityMs);

  const summary = {
    totalParticipants: mappedUsers.filter((u) => u.role === "PARTICIPANT")
      .length,
    totalAdmins: mappedUsers.filter((u) => u.role === "ADMIN").length,
    activePremiumParticipants: mappedUsers.filter(
      (u) => u.role === "PARTICIPANT" && u.isPremium,
    ).length,
    newUsersLast7Days: dbUsers.filter((u) => u.createdAt >= sevenDaysAgo)
      .length,
    flaggedOrBannedCount: mappedUsers.filter(
      (u) => u.isBanned || u.isCurrentlyLocked,
    ).length,
  };

  const availablePlans = await prisma.plan.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      price: true,
      durationDays: true,
      isActive: true,
    },
  });

  return (
    <UsersManagementClient
      currentAdminId={admin.id}
      users={mappedUsers}
      summary={summary}
      availablePlans={availablePlans}
    />
  );
}
