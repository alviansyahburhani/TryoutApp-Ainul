"use server";

import { revalidatePath } from "next/cache";
import { requireAdminUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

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

  if (!params.tryoutId || !params.userId) {
    return { ok: false, error: "Parameter tryout atau peserta tidak lengkap." };
  }

  const [tryout, targetUser] = await Promise.all([
    prisma.tryout.findUnique({
      where: { id: params.tryoutId },
      select: { id: true, slug: true, title: true },
    }),
    prisma.user.findUnique({
      where: { id: params.userId },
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

  if (!params.tryoutId) {
    return { ok: false, error: "ID paket tryout tidak ditemukan." };
  }

  const tryout = await prisma.tryout.findUnique({
    where: { id: params.tryoutId },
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
