"use server";

import { revalidatePath } from "next/cache";
import { requireAuthUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

export type UserBillingActionResult = {
  ok: boolean;
  message?: string;
  error?: string;
  invoiceNo?: string;
};

class UserBillingGuardError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserBillingGuardError";
  }
}

function generateUserInvoiceNumber(now = new Date()): string {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const rand = `${String(now.getTime()).slice(-3)}${Math.floor(100 + Math.random() * 900)}`;
  return `INV-${yyyy}${mm}${dd}-${rand}`;
}

function formatIdr(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function revalidateUserBillingPaths() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/billing", "layout");
  revalidatePath("/dashboard/chat");
  revalidatePath("/dashboard/users");
}

/**
 * Peserta memilih Paket + Metode Pembayaran Manual dan mengunggah foto bukti transfer.
 * Otomatis membuat Order (`WAITING_VERIFICATION`) sekaligus mengirim pesan `PAYMENT_PROOF` ke Chat Admin.
 */
export async function submitParticipantOrderWithProofAction(input: {
  planId: string;
  paymentMethodId: string;
  proofUrl: string;
  userNote?: string;
  idempotencyKey?: string;
}): Promise<UserBillingActionResult> {
  try {
    const user = await requireAuthUser();
    if (user.role !== "PARTICIPANT") {
      return {
        ok: false,
        error: "Hanya akun Peserta yang dapat mengajukan pembelian paket.",
      };
    }

    const cleanProofUrl = input.proofUrl.trim();
    const cleanNote = input.userNote?.trim() || "";
    const cleanIdem = input.idempotencyKey?.trim() || "";

    if (!cleanProofUrl) {
      return {
        ok: false,
        error: "Mohon unggah foto atau screenshot bukti pembayaran terlebih dahulu.",
      };
    }

    const [plan, method] = await Promise.all([
      prisma.plan.findFirst({
        where: { id: input.planId, isActive: true },
      }),
      prisma.paymentMethod.findFirst({
        where: { id: input.paymentMethodId, isActive: true },
      }),
    ]);

    if (!plan) {
      return {
        ok: false,
        error: "Paket langganan tidak ditemukan atau sudah tidak aktif.",
      };
    }
    if (!method) {
      return {
        ok: false,
        error: "Metode pembayaran tidak valid atau sudah dinonaktifkan.",
      };
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const invoiceNo = generateUserInvoiceNumber(now);

    await prisma.$transaction(async (tx) => {
      // 1. Kunci baris user untuk mencegah klik ganda membuat 2 pesanan kembar
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id} FOR UPDATE`;

      if (cleanIdem) {
        const existingKey = await tx.rateLimitBucket.findUnique({
          where: { key: `idem:user-order:${cleanIdem}` },
        });
        if (existingKey) {
          throw new UserBillingGuardError(
            "Bukti pembayaran Anda sudah terkirim sebelumnya (klik ganda berhasil dicegah).",
          );
        }
        await tx.rateLimitBucket.create({
          data: {
            key: `idem:user-order:${cleanIdem}`,
            count: 1,
            resetAt: expiresAt,
          },
        });
      }

      // 2. Pastikan tidak ada pesanan lain milik peserta ini yang masih mengantre verifikasi
      const existingWaiting = await tx.order.findFirst({
        where: {
          userId: user.id,
          status: "WAITING_VERIFICATION",
        },
        select: { invoiceNo: true },
      });

      if (existingWaiting) {
        throw new UserBillingGuardError(
          `Anda masih memiliki pengajuan bukti bayar (#${existingWaiting.invoiceNo}) yang sedang menunggu verifikasi Admin. Cek progresnya di sub-bab Riwayat Invoice.`,
        );
      }

      // 3. Simpan Order baru dengan status WAITING_VERIFICATION (Nominal Pas)
      const createdOrder = await tx.order.create({
        data: {
          invoiceNo,
          userId: user.id,
          planId: plan.id,
          paymentMethodId: method.id,
          baseAmount: plan.price,
          uniqueCode: 0,
          totalAmount: plan.price,
          status: "WAITING_VERIFICATION",
          proofUrl: cleanProofUrl,
          proofUploadedAt: now,
          userNote: cleanNote || null,
          expiresAt,
        },
      });

      // 4. Kirim otomatis pesan Bukti Pembayaran (PAYMENT_PROOF) ke ruang Chat Admin
      const conversation = await tx.conversation.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          status: "OPEN",
          lastMessageAt: now,
        },
        update: {
          status: "OPEN",
          lastMessageAt: now,
        },
      });

      const proofChatBody = [
        `Konfirmasi Bukti Pembayaran — #${invoiceNo}`,
        `Paket Dipilih: ${plan.name} (${plan.durationDays} Hari)`,
        `Nominal: ${formatIdr(plan.price)}`,
        `Tujuan Transfer: ${method.name}`,
        ...(cleanNote ? [`Catatan Pengirim: ${cleanNote}`] : []),
      ].join("\n");

      await tx.message.create({
        data: {
          conversationId: conversation.id,
          senderId: user.id,
          type: "PAYMENT_PROOF",
          attachmentUrl: cleanProofUrl,
          orderId: createdOrder.id,
          body: proofChatBody,
        },
      });
    });

    revalidateUserBillingPaths();
    return {
      ok: true,
      invoiceNo,
      message: `Bukti pembayaran untuk #${invoiceNo} berhasil dikirim! Admin akan segera memverifikasi dan mengaktifkan paket Pro Anda.`,
    };
  } catch (err) {
    if (err instanceof UserBillingGuardError) {
      return { ok: false, error: err.message };
    }
    return {
      ok: false,
      error: "Terjadi kesalahan saat mengirim bukti pembayaran.",
    };
  }
}

/**
 * Unggah ulang bukti pembayaran untuk Order milik peserta yang berstatus REJECTED atau PENDING.
 */
export async function reuploadParticipantProofAction(input: {
  orderId: string;
  proofUrl: string;
  userNote?: string;
}): Promise<UserBillingActionResult> {
  try {
    const user = await requireAuthUser();
    const cleanProofUrl = input.proofUrl.trim();
    const cleanNote = input.userNote?.trim() || "";

    if (!cleanProofUrl) {
      return { ok: false, error: "Mohon unggah foto bukti pembayaran baru." };
    }

    const order = await prisma.order.findFirst({
      where: { id: input.orderId, userId: user.id },
      include: { plan: true, paymentMethod: true },
    });

    if (!order) {
      return { ok: false, error: "Pesanan tidak ditemukan." };
    }
    if (order.status === "PAID") {
      return { ok: false, error: "Pesanan ini sudah lunas." };
    }

    const now = new Date();

    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "WAITING_VERIFICATION",
          proofUrl: cleanProofUrl,
          proofUploadedAt: now,
          userNote: cleanNote || order.userNote,
          rejectReason: null,
        },
      });

      const conversation = await tx.conversation.upsert({
        where: { userId: user.id },
        create: {
          userId: user.id,
          status: "OPEN",
          lastMessageAt: now,
        },
        update: {
          status: "OPEN",
          lastMessageAt: now,
        },
      });

      await tx.message.create({
        data: {
          conversationId: conversation.id,
          senderId: user.id,
          type: "PAYMENT_PROOF",
          attachmentUrl: cleanProofUrl,
          orderId: order.id,
          body: [
            `Unggah Ulang Bukti Pembayaran — #${order.invoiceNo}`,
            `Paket: ${order.plan.name}`,
            `Nominal: ${formatIdr(order.totalAmount)}`,
            ...(cleanNote ? [`Catatan Baru: ${cleanNote}`] : []),
          ].join("\n"),
        },
      });
    });

    revalidateUserBillingPaths();
    return {
      ok: true,
      message: `Bukti pembayaran baru untuk #${order.invoiceNo} telah dikirim kembali ke Admin.`,
    };
  } catch {
    return { ok: false, error: "Gagal mengirim ulang bukti pembayaran." };
  }
}

/**
 * Batalkan pesanan yang belum disetujui Admin (`PENDING` / `WAITING_VERIFICATION`).
 */
export async function cancelParticipantOrderAction(input: {
  orderId: string;
}): Promise<UserBillingActionResult> {
  try {
    const user = await requireAuthUser();
    const order = await prisma.order.findFirst({
      where: { id: input.orderId, userId: user.id },
    });

    if (!order) {
      return { ok: false, error: "Pesanan tidak ditemukan." };
    }
    if (order.status === "PAID") {
      return {
        ok: false,
        error: "Pesanan yang sudah lunas tidak dapat dibatalkan.",
      };
    }

    await prisma.order.update({
      where: { id: order.id },
      data: { status: "CANCELLED" },
    });

    revalidateUserBillingPaths();
    return {
      ok: true,
      message: `Pesanan #${order.invoiceNo} telah dibatalkan.`,
    };
  } catch {
    return { ok: false, error: "Gagal membatalkan pesanan." };
  }
}
