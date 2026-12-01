"use server";

import { revalidatePath } from "next/cache";
import { requireAdminUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

export type AdminUserActionResult = {
  ok: boolean;
  message?: string;
  error?: string;
};

function revalidateUserAdminPaths() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/users");
  revalidatePath("/dashboard/billing", "layout");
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
