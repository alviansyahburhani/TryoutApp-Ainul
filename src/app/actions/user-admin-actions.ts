"use server";

import { revalidatePath } from "next/cache";
import { requireAdminUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

export type AdminUserActionResult = {
  ok: boolean;
  message?: string;
  error?: string;
};

/**
 * Pastikan paket default untuk pemberian Pro manual tersedia di tabel `plans`.
 */
async function ensureManualProPlan(durationDays: number) {
  const planName = `Akses Pro (${durationDays} Hari)`;
  const existing = await prisma.plan.findFirst({
    where: {
      durationDays,
      coversAll: true,
    },
    orderBy: { createdAt: "asc" },
  });

  if (existing) return existing;

  return prisma.plan.create({
    data: {
      name: planName,
      description: `Paket akses penuh seluruh modul materi & simulasi tryout selama ${durationDays} hari.`,
      price: 0,
      durationDays,
      coversAll: true,
      isActive: false, // paket internal manual admin
      sortOrder: 99,
    },
  });
}

function revalidateUserAdminPaths() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/users");
}

/**
 * Berikan atau perpanjang akses Pro / Premium secara manual ke pengguna.
 * Sekaligus menyentuh `updatedAt` user agar barisnya langsung naik ke urutan paling atas.
 */
export async function grantManualPremiumAction(input: {
  targetUserId: string;
  durationDays: number;
  idempotencyKey?: string;
  confirmExtension?: boolean;
}): Promise<AdminUserActionResult> {
  try {
    const admin = await requireAdminUser();
    const days = Math.max(
      1,
      Math.min(3650, Math.floor(Number(input.durationDays) || 30)),
    );
    const now = new Date();
    const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
    const cleanIdem = input.idempotencyKey?.trim() || "";
    const plan = await ensureManualProPlan(days);

    let resultError = "";
    let targetLabel = "";

    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${input.targetUserId} FOR UPDATE`;

      if (cleanIdem) {
        const existingKey = await tx.rateLimitBucket.findUnique({
          where: { key: `idem:grant-days:${cleanIdem}` },
        });
        if (existingKey) {
          resultError =
            "Permintaan ini sudah diproses sebelumnya (klik ganda berhasil dicegah).";
          return;
        }
        await tx.rateLimitBucket.create({
          data: {
            key: `idem:grant-days:${cleanIdem}`,
            count: 1,
            resetAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
          },
        });
      }

      const target = await tx.user.findUnique({
        where: { id: input.targetUserId },
        select: { id: true, name: true, email: true },
      });

      if (!target) {
        resultError = "Pengguna tidak ditemukan.";
        return;
      }
      targetLabel = target.name || target.email;

      const waitingOrder = await tx.order.findFirst({
        where: { userId: target.id, status: "WAITING_VERIFICATION" },
        select: { invoiceNo: true },
      });
      if (waitingOrder) {
        resultError = `Peserta sedang memiliki bukti bayar (#${waitingOrder.invoiceNo}) yang menunggu verifikasi. Silakan Accept dari menu Verifikasi & Invoice agar tidak terkirim dua kali.`;
        return;
      }

      const recentSub = await tx.subscription.findFirst({
        where: {
          userId: target.id,
          status: "ACTIVE",
          createdAt: { gt: fiveMinutesAgo },
        },
        include: { grantedBy: { select: { name: true, email: true } } },
      });
      if (recentSub) {
        const granter =
          recentSub.grantedBy?.name || recentSub.grantedBy?.email || "Admin";
        resultError = `Ditahan otomatis! Paket peserta ini baru saja diaktifkan oleh ${granter} kurang dari 5 menit lalu.`;
        return;
      }

      const activeSub = await tx.subscription.findFirst({
        where: { userId: target.id, status: "ACTIVE", endsAt: { gt: now } },
        orderBy: { endsAt: "desc" },
      });

      if (activeSub && !input.confirmExtension) {
        resultError =
          "Peserta ini masih berstatus Pro Aktif. Centang kotak konfirmasi perpanjangan terlebih dahulu jika benar ingin menambah masa aktif.";
        return;
      }

      const baseStart =
        activeSub && activeSub.endsAt > now ? activeSub.endsAt : now;
      const endsAt = new Date(baseStart.getTime() + days * 24 * 60 * 60 * 1000);

      await tx.subscription.create({
        data: {
          userId: target.id,
          planId: plan.id,
          status: "ACTIVE",
          startsAt: now,
          endsAt,
          grantedById: admin.id,
        },
      });

      await tx.user.update({
        where: { id: target.id },
        data: { updatedAt: now },
      });

      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: "SUBSCRIPTION_GRANTED_MANUAL",
          targetType: "User",
          targetId: target.id,
          meta: {
            email: target.email,
            durationDays: days,
            isExtension: Boolean(activeSub),
            endsAt: endsAt.toISOString(),
          },
        },
      });
    });

    if (resultError) {
      return { ok: false, error: resultError };
    }

    revalidateUserAdminPaths();
    revalidatePath("/dashboard/billing", "layout");
    return {
      ok: true,
      message: `Akses Pro (${days} hari) berhasil diaktifkan untuk ${targetLabel}.`,
    };
  } catch {
    return {
      ok: false,
      error: "Gagal memberikan akses Pro manual.",
    };
  }
}

/**
 * Cabut seluruh langganan Pro / Premium aktif milik pengguna.
 */
export async function revokePremiumAction(input: {
  targetUserId: string;
}): Promise<AdminUserActionResult> {
  try {
    const admin = await requireAdminUser();
    const now = new Date();

    const target = await prisma.user.findUnique({
      where: { id: input.targetUserId },
      select: { id: true, name: true, email: true },
    });

    if (!target) {
      return { ok: false, error: "Pengguna tidak ditemukan." };
    }

    await prisma.$transaction([
      prisma.subscription.updateMany({
        where: {
          userId: target.id,
          status: "ACTIVE",
          endsAt: { gt: now },
        },
        data: {
          status: "REVOKED",
          updatedAt: now,
        },
      }),
      prisma.user.update({
        where: { id: target.id },
        data: { updatedAt: now },
      }),
      prisma.auditLog.create({
        data: {
          actorId: admin.id,
          action: "SUBSCRIPTION_REVOKED_MANUAL",
          targetType: "User",
          targetId: target.id,
          meta: { email: target.email },
        },
      }),
    ]);

    revalidateUserAdminPaths();
    return {
      ok: true,
      message: `Akses Pro untuk ${target.name || target.email} telah dicabut.`,
    };
  } catch {
    return {
      ok: false,
      error: "Gagal mencabut akses Pro pengguna.",
    };
  }
}

/**
 * Bekukan (Ban) atau aktifkan kembali (Unban) akun pengguna.
 */
export async function toggleBanUserAction(input: {
  targetUserId: string;
}): Promise<AdminUserActionResult> {
  try {
    const admin = await requireAdminUser();
    if (input.targetUserId === admin.id) {
      return {
        ok: false,
        error: "Anda tidak dapat membekukan akun Admin milik sendiri.",
      };
    }

    const target = await prisma.user.findUnique({
      where: { id: input.targetUserId },
      select: { id: true, name: true, email: true, isBanned: true },
    });

    if (!target) {
      return { ok: false, error: "Pengguna tidak ditemukan." };
    }

    const nextBanned = !target.isBanned;

    await prisma.$transaction([
      prisma.user.update({
        where: { id: target.id },
        data: {
          isBanned: nextBanned,
          // Jika dibekukan, naikkan tokenVersion agar seluruh sesi aktif langsung terputus
          ...(nextBanned ? { tokenVersion: { increment: 1 } } : {}),
        },
      }),
      prisma.auditLog.create({
        data: {
          actorId: admin.id,
          action: nextBanned ? "USER_BANNED" : "USER_UNBANNED",
          targetType: "User",
          targetId: target.id,
          meta: { email: target.email },
        },
      }),
    ]);

    revalidateUserAdminPaths();
    return {
      ok: true,
      message: nextBanned
        ? `Akun ${target.name || target.email} berhasil dibekukan.`
        : `Akun ${target.name || target.email} telah diaktifkan kembali.`,
    };
  } catch {
    return {
      ok: false,
      error: "Gagal mengubah status blokir akun.",
    };
  }
}

/**
 * Buka kunci akun yang terkunci sementara karena salah password 5x (brute-force lock).
 */
export async function unlockUserLoginAction(input: {
  targetUserId: string;
}): Promise<AdminUserActionResult> {
  try {
    const admin = await requireAdminUser();
    const target = await prisma.user.findUnique({
      where: { id: input.targetUserId },
      select: { id: true, name: true, email: true },
    });

    if (!target) {
      return { ok: false, error: "Pengguna tidak ditemukan." };
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: target.id },
        data: {
          failedLoginAttempts: 0,
          lockedUntil: null,
        },
      }),
      prisma.auditLog.create({
        data: {
          actorId: admin.id,
          action: "USER_LOGIN_UNLOCKED",
          targetType: "User",
          targetId: target.id,
          meta: { email: target.email },
        },
      }),
    ]);

    revalidateUserAdminPaths();
    return {
      ok: true,
      message: `Kunci login sementara pada akun ${target.name || target.email} berhasil dibuka.`,
    };
  } catch {
    return {
      ok: false,
      error: "Gagal membuka kunci login akun.",
    };
  }
}

/**
 * Paksa keluar (logout) seluruh perangkat aktif milik pengguna dengan menaikkan tokenVersion.
 */
export async function forceLogoutUserDevicesAction(input: {
  targetUserId: string;
}): Promise<AdminUserActionResult> {
  try {
    const admin = await requireAdminUser();
    if (input.targetUserId === admin.id) {
      return {
        ok: false,
        error: "Gunakan tombol Keluar untuk mengeluarkan sesi Anda sendiri.",
      };
    }

    const target = await prisma.user.findUnique({
      where: { id: input.targetUserId },
      select: { id: true, name: true, email: true },
    });

    if (!target) {
      return { ok: false, error: "Pengguna tidak ditemukan." };
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: target.id },
        data: {
          tokenVersion: { increment: 1 },
        },
      }),
      prisma.auditLog.create({
        data: {
          actorId: admin.id,
          action: "USER_FORCE_LOGOUT_DEVICES",
          targetType: "User",
          targetId: target.id,
          meta: { email: target.email },
        },
      }),
    ]);

    revalidateUserAdminPaths();
    return {
      ok: true,
      message: `Seluruh sesi perangkat milik ${target.name || target.email} telah diputus.`,
    };
  } catch {
    return {
      ok: false,
      error: "Gagal memutus sesi perangkat pengguna.",
    };
  }
}

/**
 * Ubah role pengguna antara PARTICIPANT <-> ADMIN (tidak bisa mengubah diri sendiri).
 */
export async function changeUserRoleAction(input: {
  targetUserId: string;
  newRole: "ADMIN" | "PARTICIPANT";
}): Promise<AdminUserActionResult> {
  try {
    const admin = await requireAdminUser();
    if (input.targetUserId === admin.id) {
      return {
        ok: false,
        error: "Anda tidak dapat menurunkan atau mengubah role akun sendiri.",
      };
    }

    const target = await prisma.user.findUnique({
      where: { id: input.targetUserId },
      select: { id: true, name: true, email: true, role: true },
    });

    if (!target) {
      return { ok: false, error: "Pengguna tidak ditemukan." };
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: target.id },
        data: {
          role: input.newRole,
        },
      }),
      prisma.auditLog.create({
        data: {
          actorId: admin.id,
          action: "USER_ROLE_CHANGED",
          targetType: "User",
          targetId: target.id,
          meta: {
            email: target.email,
            fromRole: target.role,
            toRole: input.newRole,
          },
        },
      }),
    ]);

    revalidateUserAdminPaths();
    return {
      ok: true,
      message: `Role ${target.name || target.email} berhasil diubah menjadi ${input.newRole === "ADMIN" ? "Admin" : "Peserta"}.`,
    };
  } catch {
    return {
      ok: false,
      error: "Gagal mengubah role pengguna.",
    };
  }
}
