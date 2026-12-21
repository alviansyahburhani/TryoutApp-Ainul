"use server";

import { requireAuthUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import {
  deleteFileFromStorage,
  isTrustedStorageUrl,
  resolveExistingLocalUploadPath,
} from "@/lib/storage";
import { PRO_SUBSCRIPTION_WHERE } from "@/lib/subscription-access";
import {
  formatPlanDurationLabel,
  isLifetimeDate,
  isLifetimeDuration,
} from "@/components/billing/billing-types";
import {
  formatIdrCurrency,
  generateSecureClaimNumber,
  generateSecureInvoiceNumber,
  revalidateBillingEcosystemPaths,
} from "@/lib/billing-domain";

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

/**
 * Checkout Pesanan Gaya Shopee (Tanpa Upload Gambar di Awal):
 * Membuat Order berstatus `PENDING` (Proses Pembayaran) dengan batas waktu bayar 24 jam,
 * mengunci baris pengguna (`FOR UPDATE`), mencegah klik ganda (`idempotencyKey`),
 * sekaligus mencatat kartu ringkasan pesanan di ruang Chat terpadu.
 */
export async function checkoutParticipantOrderAction(input: {
  planId: string;
  paymentMethodId: string;
  idempotencyKey?: string;
}): Promise<UserBillingActionResult> {
  try {
    const user = await requireAuthUser();
    if (user.role !== "PARTICIPANT") {
      return {
        ok: false,
        error: "Hanya akun Peserta yang dapat melakukan checkout paket.",
      };
    }

    if (!user.profileCompletedAt || !user.whatsapp || !user.domicile) {
      return {
        ok: false,
        error:
          "Silakan lengkapi Nama Lengkap, Nomor WhatsApp, dan Alamat Domisili terlebih dahulu sebelum checkout Paket Pro.",
      };
    }

    const cleanIdem = input.idempotencyKey?.trim() || "";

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
    if (!plan.coversAll || plan.price <= 0) {
      return {
        ok: false,
        error:
          "Paket gratis diklaim melalui tombol Klaim dengan Syarat (tanpa transfer rekening).",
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
    const invoiceNo = generateSecureInvoiceNumber(now);

    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id} FOR UPDATE`;

      if (cleanIdem) {
        const existingKey = await tx.rateLimitBucket.findUnique({
          where: { key: `idem:checkout:${cleanIdem}` },
        });
        if (existingKey) {
          throw new UserBillingGuardError(
            "Pesanan ini sudah dibuat sebelumnya (klik ganda berhasil dicegah).",
          );
        }
        await tx.rateLimitBucket.create({
          data: {
            key: `idem:checkout:${cleanIdem}`,
            count: 1,
            resetAt: expiresAt,
          },
        });
      }

      // Kunci otomatis jika peserta sudah memiliki paket Lifetime Access aktif
      const activeLifetimeSub = await tx.subscription.findFirst({
        where: {
          userId: user.id,
          status: "ACTIVE",
          endsAt: { gt: now },
          ...PRO_SUBSCRIPTION_WHERE,
        },
        orderBy: { endsAt: "desc" },
        select: {
          endsAt: true,
          planDurationDays: true,
          plan: { select: { durationDays: true } },
        },
      });
      if (
        activeLifetimeSub &&
        (isLifetimeDate(activeLifetimeSub.endsAt) ||
          isLifetimeDuration(
            activeLifetimeSub.plan?.durationDays ??
            activeLifetimeSub.planDurationDays,
          ))
      ) {
        throw new UserBillingGuardError(
          "Akun Anda sudah berstatus Lifetime Access sehingga tidak perlu membeli paket baru lagi.",
        );
      }

      // Hanguskan otomatis jika ada order PENDING lama yang sudah melewati batas waktu
      await tx.order.updateMany({
        where: {
          userId: user.id,
          status: "PENDING",
          expiresAt: { lte: now },
        },
        data: { status: "EXPIRED" },
      });

      // Cegah penumpukan pesanan Pro gantung (klaim gratis Rp 0 TIDAK menghalangi peserta untuk upgrade ke Paket Pro!)
      const activeUnfinishedOrder = await tx.order.findFirst({
        where: {
          userId: user.id,
          totalAmount: { gt: 0 },
          OR: [
            { status: "PENDING", expiresAt: { gt: now } },
            { status: "WAITING_VERIFICATION" },
          ],
        },
        select: { invoiceNo: true, status: true },
      });

      if (activeUnfinishedOrder) {
        const statusLabel =
          activeUnfinishedOrder.status === "PENDING"
            ? "Proses Pembayaran"
            : "Menunggu Accept";
        throw new UserBillingGuardError(
          `Anda masih memiliki pesanan aktif #${activeUnfinishedOrder.invoiceNo} (${statusLabel}). Selesaikan atau batalkan pesanan tersebut terlebih dahulu di menu Pesanan & Invoice.`,
        );
      }

      const createdOrder = await tx.order.create({
        data: {
          invoiceNo,
          userId: user.id,
          planId: plan.id,
          planName: plan.name,
          planDurationDays: plan.durationDays,
          paymentMethodId: method.id,
          baseAmount: plan.price,
          uniqueCode: 0,
          totalAmount: plan.price,
          status: "PENDING",
          expiresAt,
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

      const checkoutSummaryBody = [
        `Pesanan Baru Dibuat — #${invoiceNo}`,
        `Paket: ${plan.name} (${formatPlanDurationLabel(plan.durationDays)})`,
        `Nominal Pembayaran: ${formatIdrCurrency(plan.price)}`,
        `Metode Tujuan: ${method.name}${method.accountNumber ? ` (${method.accountNumber})` : ""}`,
        `Batas Waktu Bayar: 24 Jam`,
      ].join("\n");

      await tx.message.create({
        data: {
          conversationId: conversation.id,
          senderId: user.id,
          type: "SYSTEM",
          orderId: createdOrder.id,
          body: checkoutSummaryBody,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "ORDER_CHECKOUT_CREATED",
          targetType: "Order",
          targetId: createdOrder.id,
          meta: {
            invoiceNo,
            planName: plan.name,
            totalAmount: plan.price,
            paymentMethod: method.name,
          },
        },
      });
    });

    revalidateBillingEcosystemPaths();
    return {
      ok: true,
      invoiceNo,
      message: `Pesanan #${invoiceNo} berhasil dibuat! Silakan selesaikan pembayaran sebelum batas waktu 24 jam berakhir.`,
    };
  } catch (err) {
    if (err instanceof UserBillingGuardError) {
      return { ok: false, error: err.message };
    }
    return {
      ok: false,
      error: "Terjadi kesalahan saat membuat pesanan.",
    };
  }
}

/**
 * Klaim Paket Tryout Gratis Bersyarat (`Rp 0`, `coversAll = false`):
 * - Otomatis menolak apabila user sudah berstatus `Member Pro` (`isPremium = true`).
 * - Tanpa pilihan rekening bank & tanpa kode unik Rupiah (`totalAmount = 0`).
 * - Menyimpan bukti screenshot syarat terkompresi dan mengirimkannya langsung ke Inbox Chat Admin.
 */
export async function claimFreeConditionalPlanAction(input: {
  planId: string;
  proofUrl: string;
  userNote?: string;
  idempotencyKey?: string;
}): Promise<UserBillingActionResult> {
  const cleanProofUrl = (input.proofUrl ?? "").trim();
  let claimPersisted = false;

  async function cleanupOrphanProofIfUnused() {
    if (claimPersisted || !cleanProofUrl || !isTrustedStorageUrl(cleanProofUrl)) {
      return;
    }
    try {
      const [usedByOrder, usedByMsg] = await Promise.all([
        prisma.order.count({ where: { proofUrl: cleanProofUrl } }),
        prisma.message.count({ where: { attachmentUrl: cleanProofUrl } }),
      ]);
      if (usedByOrder === 0 && usedByMsg === 0) {
        await deleteFileFromStorage(cleanProofUrl);
      }
    } catch {
      // Abaikan error pembersihan agar pesan kegagalan utama tetap kembali ke user
    }
  }

  try {
    const user = await requireAuthUser();
    if (user.role !== "PARTICIPANT") {
      await cleanupOrphanProofIfUnused();
      return {
        ok: false,
        error: "Hanya akun Peserta yang dapat mengajukan klaim akses gratis.",
      };
    }

    if (user.isPremium) {
      await cleanupOrphanProofIfUnused();
      return {
        ok: false,
        error:
          "Akun Anda sudah berstatus Member Pro sehingga seluruh Tryout sudah terbuka penuh tanpa perlu klaim syarat.",
      };
    }

    if (
      !cleanProofUrl ||
      !isTrustedStorageUrl(cleanProofUrl) ||
      (cleanProofUrl.startsWith("/uploads/") &&
        !cleanProofUrl.startsWith("/uploads/proofs/"))
    ) {
      return {
        ok: false,
        error:
          "Foto bukti pemenuhan syarat tidak valid atau belum diunggah. Silakan pilih dan unggah ulang screenshot Anda.",
      };
    }

    // Pastikan file bukti benar-benar ada secara fisik di disk VPS (mencegah gambar broken 404 terkirim ke Admin)
    if (cleanProofUrl.startsWith("/uploads/")) {
      const physicalPath = await resolveExistingLocalUploadPath(cleanProofUrl);
      if (!physicalPath) {
        return {
          ok: false,
          error:
            "File bukti persyaratan tidak ditemukan di server (kemungkinan unggahan sebelumnya terputus). Silakan pilih dan unggah ulang foto bukti Anda.",
        };
      }
    }

    const cleanNote = (input.userNote ?? "").trim().slice(0, 240);
    const cleanIdem = input.idempotencyKey?.trim() || "";

    const plan = await prisma.plan.findFirst({
      where: {
        id: input.planId,
        isActive: true,
        coversAll: false,
      },
    });

    if (!plan) {
      await cleanupOrphanProofIfUnused();
      return {
        ok: false,
        error:
          "Program Tryout Gratis ini sudah ditutup atau tidak ditemukan.",
      };
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const claimNo = generateSecureClaimNumber(now);

    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id} FOR UPDATE`;

      if (cleanIdem) {
        const existingKey = await tx.rateLimitBucket.findUnique({
          where: { key: `idem:claim-free:${cleanIdem}` },
        });
        if (existingKey) {
          throw new UserBillingGuardError(
            "Pengajuan klaim ini sudah terkirim sebelumnya (klik ganda berhasil dicegah).",
          );
        }
        await tx.rateLimitBucket.create({
          data: {
            key: `idem:claim-free:${cleanIdem}`,
            count: 1,
            resetAt: expiresAt,
          },
        });
      }

      const existingActiveFreeSub = await tx.subscription.findFirst({
        where: {
          userId: user.id,
          planId: plan.id,
          status: "ACTIVE",
          endsAt: { gt: now },
        },
        select: { id: true },
      });
      if (existingActiveFreeSub) {
        throw new UserBillingGuardError(
          `Akses gratis untuk "${plan.name}" sudah aktif di akun Anda. Silakan langsung buka menu Simulasi Tryout.`,
        );
      }

      const existingWaitingClaim = await tx.order.findFirst({
        where: {
          userId: user.id,
          planId: plan.id,
          status: "WAITING_VERIFICATION",
        },
        select: { invoiceNo: true },
      });
      if (existingWaitingClaim) {
        throw new UserBillingGuardError(
          `Bukti syarat Anda (#${existingWaitingClaim.invoiceNo}) untuk paket ini masih menunggu verifikasi Admin.`,
        );
      }

      const createdClaim = await tx.order.create({
        data: {
          invoiceNo: claimNo,
          userId: user.id,
          planId: plan.id,
          planName: plan.name,
          planDurationDays: plan.durationDays,
          paymentMethodId: null,
          baseAmount: 0,
          uniqueCode: 0,
          totalAmount: 0,
          status: "WAITING_VERIFICATION",
          proofUrl: cleanProofUrl,
          proofUploadedAt: now,
          userNote: cleanNote || null,
          expiresAt,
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

      const claimChatBody = [
        `Klaim Akses Tryout Gratis — #${claimNo}`,
        `Program: ${plan.name} (${formatPlanDurationLabel(plan.durationDays)})`,
        cleanNote
          ? `Catatan Peserta: ${cleanNote}`
          : `Bukti pemenuhan persyaratan klaim gratis terlampir.`,
      ].join("\n");

      await tx.message.create({
        data: {
          conversationId: conversation.id,
          senderId: user.id,
          type: "PAYMENT_PROOF",
          attachmentUrl: cleanProofUrl,
          orderId: createdClaim.id,
          body: claimChatBody,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "FREE_PLAN_CLAIM_SUBMITTED",
          targetType: "Order",
          targetId: createdClaim.id,
          meta: {
            claimNo,
            planId: plan.id,
            planName: plan.name,
          },
        },
      });
      claimPersisted = true;
    });

    revalidateBillingEcosystemPaths();
    return {
      ok: true,
      invoiceNo: claimNo,
      message: `Bukti syarat #${claimNo} berhasil dikirim! Admin akan segera memverifikasi klaim akses tryout gratis Anda.`,
    };
  } catch (err) {
    await cleanupOrphanProofIfUnused();
    if (err instanceof UserBillingGuardError) {
      return { ok: false, error: err.message };
    }
    return {
      ok: false,
      error:
        "Gagal menyimpan pengajuan klaim gratis ke server. Silakan coba kirim ulang beberapa saat lagi.",
    };
  }
}

/**
 * Batalkan pesanan yang masih berstatus `PENDING` (Proses Pembayaran) secara atomik.
 * Dilengkapi penguncian baris (`FOR UPDATE`) agar tidak bertabrakan jika Admin sedang memproses verifikasi.
 */
export async function cancelParticipantOrderAction(input: {
  orderId: string;
}): Promise<UserBillingActionResult> {
  try {
    const user = await requireAuthUser();
    const now = new Date();
    let cancelledInvoiceNo = "";

    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM orders WHERE id = ${input.orderId} FOR UPDATE`;

      const order = await tx.order.findFirst({
        where: { id: input.orderId, userId: user.id },
      });

      if (!order) {
        throw new UserBillingGuardError("Pesanan tidak ditemukan.");
      }
      if (order.status === "PAID") {
        throw new UserBillingGuardError(
          "Pesanan yang sudah selesai (lunas) tidak dapat dibatalkan.",
        );
      }
      if (order.status === "WAITING_VERIFICATION") {
        throw new UserBillingGuardError(
          "Bukti pembayaran pesanan ini sedang diperiksa Admin dan tidak dapat dibatalkan sepihak.",
        );
      }
      if (order.status !== "PENDING") {
        throw new UserBillingGuardError(
          `Pesanan #${order.invoiceNo} sudah berstatus tidak aktif (${order.status}).`,
        );
      }

      cancelledInvoiceNo = order.invoiceNo;

      await tx.order.update({
        where: { id: order.id },
        data: { status: "CANCELLED" },
      });

      await tx.auditLog.create({
        data: {
          actorId: user.id,
          action: "ORDER_CANCELLED_BY_USER",
          targetType: "Order",
          targetId: order.id,
          meta: { invoiceNo: order.invoiceNo, cancelledAt: now.toISOString() },
        },
      });
    });

    revalidateBillingEcosystemPaths();
    return {
      ok: true,
      message: `Pesanan #${cancelledInvoiceNo} telah dibatalkan dan dipindahkan ke tab Dibatalkan.`,
    };
  } catch (err) {
    if (err instanceof UserBillingGuardError) {
      return { ok: false, error: err.message };
    }
    return { ok: false, error: "Gagal membatalkan pesanan." };
  }
}
