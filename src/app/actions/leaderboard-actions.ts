"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminUser, requireAuthUser } from "@/lib/auth-guard";
import {
  loadTryoutLeaderboardData,
  type LeaderboardParticipantRow,
} from "@/lib/leaderboard-data";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

const safeIdSchema = z.string().trim().min(1).max(64);
const resetUserLeaderboardSchema = z
  .object({
    tryoutId: safeIdSchema,
    userId: safeIdSchema,
  })
  .strict();
const resetTryoutLeaderboardSchema = z
  .object({
    tryoutId: safeIdSchema,
  })
  .strict();

export type ParticipantPublicRankItem = {
  rank: number;
  isCurrentUser: boolean;
  userName: string;
  userImage: string | null;
  totalScore: number;
  maxPossibleScore: number;
  isPassed: boolean;
  durationSeconds: number;
  sectionScores: Array<{
    section: string;
    score: number;
  }>;
};

export type ParticipantTryoutLeaderboardView = {
  tryout: {
    id: string;
    slug: string;
    title: string;
    category: string;
    passingScore: number;
    maxPossibleScore: number;
  };
  totalParticipants: number;
  podiumTop3: [
    ParticipantPublicRankItem | null,
    ParticipantPublicRankItem | null,
    ParticipantPublicRankItem | null,
  ];
  rank4To5: ParticipantPublicRankItem[];
  currentUserOutsideTop5: ParticipantPublicRankItem | null;
  hasCurrentUserAttempted: boolean;
};

function toPublicRankItem(
  row: LeaderboardParticipantRow,
  currentUserId: string,
): ParticipantPublicRankItem {
  return {
    rank: row.rank,
    isCurrentUser: row.userId === currentUserId,
    userName: row.userName,
    userImage: row.userImage,
    totalScore: row.totalScore,
    maxPossibleScore: row.maxPossibleScore,
    isPassed: row.isPassed,
    durationSeconds: row.durationSeconds,
    sectionScores: row.sectionScores.map((s) => ({
      section: s.section,
      score: s.score,
    })),
  };
}

/**
 * Mengambil data papan peringkat khusus tampilan Peserta (aman & ringkas):
 * - Hanya mengirim nama, avatar, skor per subtes, durasi, total skor, dan status PG (tanpa instansi/email/WA/soal).
 * - Mengecualikan akun Admin agar akun testing Admin tidak mengambil posisi podium peserta.
 * - Hanya mengirim Top 3 Podium + Peringkat 4–5 + baris milik peserta sendiri jika berada di luar Top 5.
 */
export async function getParticipantTryoutLeaderboardAction(
  tryoutId: string,
): Promise<{
  ok: boolean;
  data?: ParticipantTryoutLeaderboardView;
  error?: string;
}> {
  const user = await requireAuthUser();

  const parsedTryoutId = safeIdSchema.safeParse(tryoutId);
  if (!parsedTryoutId.success) {
    return { ok: false, error: "ID paket tryout tidak valid." };
  }

  const rl = await rateLimit(`leaderboard-view:${user.id}`, 30, 60);
  if (!rl.success) {
    return {
      ok: false,
      error: "Terlalu banyak permintaan memuat peringkat. Silakan tunggu sebentar.",
    };
  }

  const payload = await loadTryoutLeaderboardData(parsedTryoutId.data, {
    includeAdmins: false,
    includeWrongAnswerDetails: false,
  });

  if (!payload || (!payload.tryout.isPublished && user.role !== "ADMIN")) {
    return { ok: false, error: "Paket tryout tidak ditemukan." };
  }

  const rank1 = payload.rows.find((r) => r.rank === 1);
  const rank2 = payload.rows.find((r) => r.rank === 2);
  const rank3 = payload.rows.find((r) => r.rank === 3);

  const rank4To5 = payload.rows
    .filter((r) => r.rank === 4 || r.rank === 5)
    .map((r) => toPublicRankItem(r, user.id));

  const myRowRaw = payload.rows.find((r) => r.userId === user.id) ?? null;
  const currentUserOutsideTop5 =
    myRowRaw && myRowRaw.rank > 5
      ? toPublicRankItem(myRowRaw, user.id)
      : null;

  return {
    ok: true,
    data: {
      tryout: {
        id: payload.tryout.id,
        slug: payload.tryout.slug,
        title: payload.tryout.title,
        category: payload.tryout.category,
        passingScore: payload.tryout.passingScore,
        maxPossibleScore: payload.tryout.maxPossibleScore,
      },
      totalParticipants: payload.stats.totalParticipants,
      podiumTop3: [
        rank1 ? toPublicRankItem(rank1, user.id) : null,
        rank2 ? toPublicRankItem(rank2, user.id) : null,
        rank3 ? toPublicRankItem(rank3, user.id) : null,
      ],
      rank4To5,
      currentUserOutsideTop5,
      hasCurrentUserAttempted: Boolean(myRowRaw),
    },
  };
}

function revalidateLeaderboardPaths(tryoutSlug?: string | null) {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/leaderboard");
  revalidatePath("/dashboard/tryouts");
  if (tryoutSlug) {
    revalidatePath(`/dashboard/tryouts/${tryoutSlug}`);
  }
}

/**
 * Reset seluruh riwayat pengerjaan 1 peserta pada 1 paket tryout tertentu (ADMIN).
 * Menghapus TryoutAttempt peserta tersebut (beserta AttemptAnswer via Cascade)
 * sehingga skornya bersih dari papan peringkat dan peserta bisa mengerjakan ulang dari Percobaan #1.
 */
export async function resetUserTryoutLeaderboardAction(params: {
  tryoutId: string;
  userId: string;
}): Promise<{ ok: boolean; deletedCount?: number; error?: string }> {
  const admin = await requireAdminUser();

  const parsedParams = resetUserLeaderboardSchema.safeParse(params);
  if (!parsedParams.success) {
    return { ok: false, error: "Parameter tryout atau peserta tidak valid." };
  }

  const rl = await rateLimit(`admin-lb-reset:${admin.id}`, 20, 60);
  if (!rl.success) {
    return {
      ok: false,
      error: "Terlalu banyak aksi reset dalam waktu singkat. Tunggu sebentar.",
    };
  }

  const [tryout, targetUser] = await Promise.all([
    prisma.tryout.findUnique({
      where: { id: parsedParams.data.tryoutId },
      select: { id: true, slug: true, title: true },
    }),
    prisma.user.findUnique({
      where: { id: parsedParams.data.userId },
      select: { id: true, name: true, email: true },
    }),
  ]);

  if (!tryout) {
    return { ok: false, error: "Paket tryout tidak ditemukan." };
  }
  if (!targetUser) {
    return { ok: false, error: "Data peserta tidak ditemukan." };
  }

  const deleted = await prisma.tryoutAttempt.deleteMany({
    where: {
      tryoutId: tryout.id,
      userId: targetUser.id,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "LEADERBOARD_USER_RESET",
      targetType: "Tryout",
      targetId: tryout.id,
      meta: {
        tryoutTitle: tryout.title,
        userId: targetUser.id,
        userName: targetUser.name ?? targetUser.email,
        deletedAttempts: deleted.count,
      },
    },
  });

  revalidateLeaderboardPaths(tryout.slug);

  return { ok: true, deletedCount: deleted.count };
}

/**
 * Reset seluruh papan peringkat pada 1 paket tryout penuh (ADMIN).
 * Cocok saat membuka batch baru atau membersihkan data uji coba sebelum rilis.
 */
export async function resetAllTryoutLeaderboardAction(params: {
  tryoutId: string;
}): Promise<{ ok: boolean; deletedCount?: number; error?: string }> {
  const admin = await requireAdminUser();

  const parsedParams = resetTryoutLeaderboardSchema.safeParse(params);
  if (!parsedParams.success) {
    return { ok: false, error: "ID paket tryout tidak valid." };
  }

  const rl = await rateLimit(`admin-lb-reset:${admin.id}`, 20, 60);
  if (!rl.success) {
    return {
      ok: false,
      error: "Terlalu banyak aksi reset dalam waktu singkat. Tunggu sebentar.",
    };
  }

  const tryout = await prisma.tryout.findUnique({
    where: { id: parsedParams.data.tryoutId },
    select: { id: true, slug: true, title: true },
  });

  if (!tryout) {
    return { ok: false, error: "Paket tryout tidak ditemukan." };
  }

  const deleted = await prisma.tryoutAttempt.deleteMany({
    where: { tryoutId: tryout.id },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "LEADERBOARD_TRYOUT_RESET",
      targetType: "Tryout",
      targetId: tryout.id,
      meta: {
        tryoutTitle: tryout.title,
        deletedAttempts: deleted.count,
      },
    },
  });

  revalidateLeaderboardPaths(tryout.slug);

  return { ok: true, deletedCount: deleted.count };
}
