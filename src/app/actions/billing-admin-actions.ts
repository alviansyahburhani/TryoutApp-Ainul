"use server";

import { revalidatePath } from "next/cache";
import { requireAdminUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { PRO_SUBSCRIPTION_WHERE } from "@/lib/subscription-access";
import { deleteFileFromStorage } from "@/lib/storage";
import {
  computeSubscriptionEndsAt,
  formatPlanDurationLabel,
  isLifetimeDate,
  isLifetimeDuration,
  LIFETIME_DURATION_DAYS,
} from "@/components/billing/billing-types";
import {
  formatBriefDateId,
  formatIdrCurrency,
  generateSecureInvoiceNumber,
  revalidateBillingEcosystemPaths,
} from "@/lib/billing-domain";

export type BillingActionResult = {
  ok: boolean;
  message?: string;
  error?: string;
};

class BillingGuardError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BillingGuardError";
  }
}

// =====================================================================
//  SUB-BAB 2: KELOLA PAKET LANGGANAN (PLAN CRUD)
// =====================================================================

export async function savePlanAction(input: {
  id?: string;
  name: string;
  price: number;
  durationDays: number;
  description: string;
  coversAll?: boolean;
  tryoutIds?: string[];
  requirementsText?: string;
  sortOrder?: number;
  isActive: boolean;
}): Promise<BillingActionResult> {
  try {
    const admin = await requireAdminUser();
    const name = input.name.trim();
    const description = input.description.trim();
    const coversAll = input.coversAll !== false;
    const requirementsText = (input.requirementsText ?? "").trim();
    const rawPrice = Math.max(0, Math.floor(Number(input.price) || 0));
    const price = coversAll ? rawPrice : 0;
    const rawDays = Math.floor(Number(input.durationDays));
    const durationDays =
      rawDays === LIFETIME_DURATION_DAYS
        ? LIFETIME_DURATION_DAYS
        : Math.max(1, Math.min(3650, rawDays || 0));
    const sortOrder = Math.floor(Number(input.sortOrder) || 0);

    if (name.length < 3) {
      return { ok: false, error: "Nama paket minimal 3 karakter." };
    }

    if (coversAll && price <= 0) {
      return {
        ok: false,
        error:
          "Paket Pro Penuh wajib memiliki nominal harga di atas Rp 0. Untuk program Rp 0, pilih jenis Tryout Gratis.",
      };
    }

    if (
      !Number.isFinite(rawDays) ||
      (rawDays !== LIFETIME_DURATION_DAYS && rawDays < 1)
    ) {
      return {
        ok: false,
        error: "Pilih Lifetime Access atau isi durasi aktif minimal 1 hari.",
      };
    }

    let validTryoutIds: string[] = [];
    if (!coversAll) {
      const requestedIds = Array.from(
        new Set(
          (input.tryoutIds ?? []).map((id) => id.trim()).filter(Boolean),
        ),
      );
      if (requestedIds.length === 0) {
        return {
          ok: false,
          error:
            "Pilih minimal 1 Paket Simulasi Tryout yang akan dibuka pada program gratis ini.",
        };
      }
      if (requirementsText.length < 10) {
        return {
          ok: false,
          error:
            "Tuliskan daftar persyaratan klaim minimal 10 karakter agar peserta memahami bukti yang wajib diunggah.",
        };
      }

      const foundTryouts = await prisma.tryout.findMany({
        where: { id: { in: requestedIds } },
        select: { id: true },
      });
      validTryoutIds = foundTryouts.map((t) => t.id);

      if (validTryoutIds.length === 0) {
        return {
          ok: false,
          error: "Paket Simulasi Tryout yang dipilih tidak ditemukan.",
        };
      }
    }

    const savedPlanId = await prisma.$transaction(async (tx) => {
      let planId = input.id;

      if (planId) {
        await tx.plan.update({
          where: { id: planId },
          data: {
            name,
            price,
            durationDays,
            description: description || null,
            requirementsText: coversAll ? null : requirementsText,
            coversAll,
            ...(!coversAll ? { isPopular: false } : {}),
            sortOrder,
            isActive: input.isActive,
          },
        });
      } else {
        const created = await tx.plan.create({
          data: {
            name,
            price,
            durationDays,
            description: description || null,
            requirementsText: coversAll ? null : requirementsText,
            coversAll,
            isPopular: false,
            sortOrder,
            isActive: input.isActive,
          },
        });
        planId = created.id;
      }

      await tx.planItem.deleteMany({
        where: { planId },
      });

      if (!coversAll && validTryoutIds.length > 0) {
        await tx.planItem.createMany({
          data: validTryoutIds.map((tryoutId) => ({
            planId: planId!,
            tryoutId,
          })),
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: input.id ? "PLAN_UPDATED" : "PLAN_CREATED",
          targetType: "Plan",
          targetId: planId,
          meta: {
            name,
            price,
            durationDays,
            coversAll,
            tryoutCount: validTryoutIds.length,
          },
        },
      });

      return planId;
    });

    revalidateBillingEcosystemPaths();
    revalidatePath("/dashboard/tryouts");
    return {
      ok: true,
      message: input.id
        ? `Paket "${name}" berhasil diperbarui (${savedPlanId ? (coversAll ? "Pro Penuh" : `${validTryoutIds.length} Tryout Gratis`) : ""}).`
        : `Paket baru "${name}" berhasil ditambahkan.`,
    };
  } catch {
    return { ok: false, error: "Gagal menyimpan data paket langganan." };
  }
}

export async function togglePopularPlanAction(input: {
  planId: string;
}): Promise<BillingActionResult> {
  try {
    const admin = await requireAdminUser();
    const plan = await prisma.plan.findUnique({ where: { id: input.planId } });
    if (!plan) return { ok: false, error: "Paket tidak ditemukan." };
    if (!plan.coversAll && !plan.isPopular) {
      return {
        ok: false,
        error:
          "Label Most Popular dikhususkan untuk Paket Pro Berbayar agar sorotan utama tetap pada paket unggulan Anda.",
      };
    }

    const nextPopular = !plan.isPopular;

    await prisma.$transaction(async (tx) => {
      if (nextPopular) {
        await tx.plan.updateMany({
          where: { id: { not: plan.id }, isPopular: true },
          data: { isPopular: false },
        });
      }
      await tx.plan.update({
        where: { id: plan.id },
        data: { isPopular: nextPopular },
      });
      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: nextPopular ? "PLAN_POPULAR_SET" : "PLAN_POPULAR_UNSET",
          targetType: "Plan",
          targetId: plan.id,
          meta: { name: plan.name, isPopular: nextPopular },
        },
      });
    });

    revalidateBillingEcosystemPaths();
    return {
      ok: true,
      message: nextPopular
        ? `Paket "${plan.name}" ditetapkan sebagai Most Popular (Kartu Emas Berpita).`
        : `Label Most Popular pada paket "${plan.name}" dilepas.`,
    };
  } catch {
    return { ok: false, error: "Gagal mengubah status Most Popular paket." };
  }
}

export async function togglePlanActiveAction(input: {
  planId: string;
}): Promise<BillingActionResult> {
  try {
    const admin = await requireAdminUser();
    const plan = await prisma.plan.findUnique({ where: { id: input.planId } });
    if (!plan) return { ok: false, error: "Paket tidak ditemukan." };

    const nextActive = !plan.isActive;
    await prisma.$transaction([
      prisma.plan.update({
        where: { id: plan.id },
        data: { isActive: nextActive },
      }),
      prisma.auditLog.create({
        data: {
          actorId: admin.id,
          action: nextActive ? "PLAN_ACTIVATED" : "PLAN_DEACTIVATED",
          targetType: "Plan",
          targetId: plan.id,
          meta: { name: plan.name, isActive: nextActive },
        },
      }),
    ]);

    revalidateBillingEcosystemPaths();
    revalidatePath("/dashboard/tryouts");
    return {
      ok: true,
      message: nextActive
        ? `Paket "${plan.name}" diaktifkan dan tampil untuk peserta.`
        : `Paket "${plan.name}" dinonaktifkan dari katalog peserta.`,
    };
  } catch {
    return { ok: false, error: "Gagal mengubah status aktif paket." };
  }
}

export async function deletePlanAction(input: {
  planId: string;
}): Promise<BillingActionResult> {
  try {
    const admin = await requireAdminUser();
    const plan = await prisma.plan.findUnique({
      where: { id: input.planId },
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
    });
    if (!plan) return { ok: false, error: "Paket tidak ditemukan." };

    const snapshotTryoutIds = plan.items
      .map((it) => it.tryoutId)
      .filter((id): id is string => Boolean(id));

    await prisma.$transaction(async (tx) => {
      if (plan.coversAll) {
        // Paket PRO Berbayar: simpan snapshot nama, durasi, & stempel Pro agar member PRO tetap aktif s/d waktu habis
        await tx.order.updateMany({
          where: { planId: plan.id },
          data: {
            planName: plan.name,
            planDurationDays: plan.durationDays,
            planId: null,
          },
        });
        await tx.subscription.updateMany({
          where: { planId: plan.id },
          data: {
            planName: plan.name,
            planDurationDays: plan.durationDays,
            planCoversAll: true,
            planId: null,
          },
        });
      } else {
        // Paket Tryout Gratis Bersyarat:
        // - Peserta yang SUDAH diklaim & disetujui tetap adil mendapatkan akses tryout terkait sampai sisa harinya selesai
        //   (dengan menyimpan snapshot `unlockedTryoutIds` + `planCoversAll: false` agar mustahil bocor jadi Member Pro).
        // - Kunci `freeQuestionLimit = 0` pada tryout terkait agar pendaftar baru tidak mendapat bocoran 5 soal gratis setelah promo dihapus.
        if (snapshotTryoutIds.length > 0) {
          await tx.tryout.updateMany({
            where: { id: { in: snapshotTryoutIds } },
            data: { freeQuestionLimit: 0 },
          });
        }

        await tx.order.updateMany({
          where: { planId: plan.id },
          data: {
            planName: plan.name,
            planDurationDays: plan.durationDays,
            planId: null,
          },
        });
        await tx.subscription.updateMany({
          where: { planId: plan.id },
          data: {
            planName: plan.name,
            planDurationDays: plan.durationDays,
            planCoversAll: false,
            unlockedTryoutIds: snapshotTryoutIds,
            planId: null,
          },
        });
      }

      await tx.plan.delete({ where: { id: plan.id } });
      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: "PLAN_DELETED",
          targetType: "Plan",
          targetId: plan.id,
          meta: { name: plan.name, coversAll: plan.coversAll },
        },
      });
    });

    revalidateBillingEcosystemPaths();
    revalidatePath("/dashboard/tryouts");
    return {
      ok: true,
      message: plan.coversAll
        ? `Paket "${plan.name}" berhasil dihapus dari katalog. Langganan Member Pro yang sedang berjalan tetap aman sampai masa aktifnya selesai.`
        : `Promo gratis "${plan.name}" berhasil dihapus dari katalog. Peserta yang sudah disetujui tetap dapat mengakses tryout terkait sampai masa aktif harinya selesai.`,
    };
  } catch {
    return { ok: false, error: "Gagal menghapus paket langganan." };
  }
}

// =====================================================================
//  SUB-BAB 3: KELOLA REKENING BANK, E-WALLET, & QRIS
// =====================================================================

export async function savePaymentMethodAction(input: {
  id?: string;
  name: string;
  accountName: string;
  accountNumber: string;
  qrisImageUrl: string;
  instructions: string;
  sortOrder?: number;
  isActive: boolean;
}): Promise<BillingActionResult> {
  try {
    const admin = await requireAdminUser();
    const name = input.name.trim();
    const accountName = input.accountName.trim();
    const accountNumber = input.accountNumber.trim();
    const qrisImageUrl = input.qrisImageUrl.trim();
    const instructions = input.instructions.trim();
    const sortOrder = Math.floor(Number(input.sortOrder) || 0);

    if (name.length < 2) {
      return {
        ok: false,
        error: "Nama metode pembayaran wajib diisi (contoh: Bank BCA / QRIS).",
      };
    }
    if (!accountNumber && !qrisImageUrl) {
      return {
        ok: false,
        error:
          "Isi Nomor Rekening/E-Wallet atau unggah Gambar Barcode QRIS minimal salah satu.",
      };
    }

    if (input.id) {
      const existingMethod = await prisma.paymentMethod.findUnique({
        where: { id: input.id },
        select: { qrisImageUrl: true },
      });

      const nextQrisUrl = qrisImageUrl || null;
      await prisma.paymentMethod.update({
        where: { id: input.id },
        data: {
          name,
          accountName: accountName || null,
          accountNumber: accountNumber || null,
          qrisImageUrl: nextQrisUrl,
          instructions: instructions || null,
          sortOrder,
          isActive: input.isActive,
        },
      });

      if (
        existingMethod?.qrisImageUrl &&
        existingMethod.qrisImageUrl !== nextQrisUrl
      ) {
        await deleteFileFromStorage(existingMethod.qrisImageUrl);
      }
    } else {
      await prisma.paymentMethod.create({
        data: {
          name,
          accountName: accountName || null,
          accountNumber: accountNumber || null,
          qrisImageUrl: qrisImageUrl || null,
          instructions: instructions || null,
          sortOrder,
          isActive: input.isActive,
        },
      });
    }

    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: input.id
          ? "PAYMENT_METHOD_UPDATED"
          : "PAYMENT_METHOD_CREATED",
        targetType: "PaymentMethod",
        targetId: input.id ?? undefined,
        meta: { name, accountNumber: accountNumber || "QRIS" },
      },
    });

    revalidateBillingEcosystemPaths();
    return {
      ok: true,
      message: input.id
        ? `Metode pembayaran "${name}" berhasil diperbarui.`
        : `Metode pembayaran "${name}" berhasil ditambahkan.`,
    };
  } catch {
    return { ok: false, error: "Gagal menyimpan metode pembayaran." };
  }
}

export async function togglePaymentMethodActiveAction(input: {
  methodId: string;
}): Promise<BillingActionResult> {
  try {
    const admin = await requireAdminUser();
    const method = await prisma.paymentMethod.findUnique({
      where: { id: input.methodId },
    });
    if (!method) return { ok: false, error: "Metode pembayaran tidak ditemukan." };

    const nextActive = !method.isActive;
    await prisma.$transaction([
      prisma.paymentMethod.update({
        where: { id: method.id },
        data: { isActive: nextActive },
      }),
      prisma.auditLog.create({
        data: {
          actorId: admin.id,
          action: nextActive
            ? "PAYMENT_METHOD_ACTIVATED"
            : "PAYMENT_METHOD_DEACTIVATED",
          targetType: "PaymentMethod",
          targetId: method.id,
          meta: { name: method.name, isActive: nextActive },
        },
      }),
    ]);

    revalidateBillingEcosystemPaths();
    return {
      ok: true,
      message: nextActive
        ? `Metode "${method.name}" diaktifkan.`
        : `Metode "${method.name}" dinonaktifkan.`,
    };
  } catch {
    return { ok: false, error: "Gagal mengubah status metode pembayaran." };
  }
}

export async function deletePaymentMethodAction(input: {
  methodId: string;
}): Promise<BillingActionResult> {
  try {
    const admin = await requireAdminUser();
    const method = await prisma.paymentMethod.findUnique({
      where: { id: input.methodId },
      select: { id: true, name: true, qrisImageUrl: true },
    });
    if (!method) return { ok: false, error: "Metode pembayaran tidak ditemukan." };

    await prisma.$transaction([
      // Lepaskan relasi opsional pada order lama agar riwayat invoice tetap utuh saat rekening dihapus permanen
      prisma.order.updateMany({
        where: { paymentMethodId: method.id },
        data: { paymentMethodId: null },
      }),
      prisma.paymentMethod.delete({ where: { id: method.id } }),
      prisma.auditLog.create({
        data: {
          actorId: admin.id,
          action: "PAYMENT_METHOD_DELETED",
          targetType: "PaymentMethod",
          targetId: method.id,
          meta: { name: method.name },
        },
      }),
    ]);

    if (method.qrisImageUrl) {
      await deleteFileFromStorage(method.qrisImageUrl);
    }

    revalidateBillingEcosystemPaths();
    return {
      ok: true,
      message: `Metode "${method.name}" berhasil dihapus permanen dari database.`,
    };
  } catch {
    return { ok: false, error: "Gagal menghapus metode pembayaran." };
  }
}

// =====================================================================
//  SUB-BAB 1: VERIFIKASI PEMBAYARAN (ACCEPT & REJECT + KIRIM KE CHAT)
// =====================================================================

export async function approveOrderAction(input: {
  orderId: string;
  idempotencyKey?: string;
}): Promise<BillingActionResult> {
  try {
    const admin = await requireAdminUser();
    const now = new Date();
    const cleanIdem = input.idempotencyKey?.trim() || "";

    let successMsg = "";

    await prisma.$transaction(async (tx) => {
      // 1. Kunci baris Order di PostgreSQL agar 2 Admin tidak bisa meng-Accept order yang sama bersamaan
      await tx.$queryRaw`SELECT id FROM orders WHERE id = ${input.orderId} FOR UPDATE`;

      if (cleanIdem) {
        const existingIdem = await tx.rateLimitBucket.findUnique({
          where: { key: `idem:approve:${cleanIdem}` },
        });
        if (existingIdem) {
          throw new BillingGuardError(
            "Permintaan Accept ini sudah diproses (klik ganda berhasil dicegah).",
          );
        }
        await tx.rateLimitBucket.create({
          data: {
            key: `idem:approve:${cleanIdem}`,
            count: 1,
            resetAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
          },
        });
      }

      const order = await tx.order.findUnique({
        where: { id: input.orderId },
        include: {
          plan: {
            include: {
              items: {
                where: { tryoutId: { not: null } },
                select: { tryoutId: true },
              },
            },
          },
          subscription: true,
        },
      });

      if (!order) {
        throw new BillingGuardError("Data order tidak ditemukan.");
      }
      if (order.status === "PAID" || order.subscription) {
        throw new BillingGuardError(
          `Order #${order.invoiceNo} sudah berstatus LUNAS sebelumnya. Aktivasi ganda ditahan otomatis.`,
        );
      }
      if (order.status !== "WAITING_VERIFICATION" && order.status !== "PENDING") {
        throw new BillingGuardError(
          `Order #${order.invoiceNo} sudah berstatus ${order.status} (dibatalkan/kadaluarsa/ditolak) sehingga tidak dapat disetujui.`,
        );
      }

      // 2. Kunci baris User di PostgreSQL selama perhitungan masa aktif langganan
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${order.userId} FOR UPDATE`;

      const targetUser = await tx.user.findUnique({
        where: { id: order.userId },
        select: {
          id: true,
          name: true,
          email: true,
          subscriptions: {
            where: {
              status: "ACTIVE",
              endsAt: { gt: now },
              ...PRO_SUBSCRIPTION_WHERE,
            },
            orderBy: { endsAt: "desc" },
            take: 1,
          },
        },
      });

      if (!targetUser) {
        throw new BillingGuardError("Akun peserta tidak ditemukan.");
      }

      const resolvedPlanName =
        order.plan?.name ?? order.planName ?? "Paket Premium";
      const resolvedDurationDays =
        order.plan?.durationDays ?? order.planDurationDays ?? 30;

      const isFreeConditionalOrder = order.plan
        ? !order.plan.coversAll
        : order.totalAmount === 0;

      const activeSub = targetUser.subscriptions[0] ?? null;
      const baseStart =
        !isFreeConditionalOrder && activeSub && activeSub.endsAt > now
          ? activeSub.endsAt
          : now;
      const endsAt = computeSubscriptionEndsAt(baseStart, resolvedDurationDays);
      const periodLine = isLifetimeDuration(resolvedDurationDays)
        ? `${isFreeConditionalOrder ? "Masa Aktif Tryout" : "Masa Aktif Pro"}: Lifetime Access`
        : `${isFreeConditionalOrder ? "Masa Aktif Tryout" : "Masa Aktif Pro"}: ${formatBriefDateId(now)} s/d ${formatBriefDateId(endsAt)}`;

      const invoiceChatBody = isFreeConditionalOrder
        ? [
          `Klaim Akses Gratis Disetujui — #${order.invoiceNo}`,
          `Paket: ${resolvedPlanName} (${formatPlanDurationLabel(resolvedDurationDays)})`,
          periodLine,
          `Persyaratan Anda telah diverifikasi Admin. Silakan buka menu Simulasi Tryout untuk mengerjakan seluruh soal & pembahasan paket tryout yang termasuk dalam program ini.`,
        ].join("\n")
        : [
          `Pembayaran Disetujui — Invoice Resmi #${order.invoiceNo}`,
          `Paket: ${resolvedPlanName} (${formatPlanDurationLabel(resolvedDurationDays)})`,
          `Nominal Lunas: ${formatIdrCurrency(order.totalAmount)}`,
          periodLine,
          `Seluruh modul materi PDF, simulasi tryout CAT, & ID Card Pro Anda sudah aktif. Anda dapat mengunduh Invoice PDF resmi di menu Billing & Paket.`,
        ].join("\n");

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "PAID",
          planName: resolvedPlanName,
          planDurationDays: resolvedDurationDays,
          verifiedById: admin.id,
          verifiedAt: now,
          rejectReason: null,
        },
      });

      const snapshotOrderTryoutIds = isFreeConditionalOrder
        ? (order.plan?.items ?? [])
            .map((it) => it.tryoutId)
            .filter((id): id is string => Boolean(id))
        : [];

      await tx.subscription.create({
        data: {
          userId: order.userId,
          planId: order.planId,
          planName: resolvedPlanName,
          planDurationDays: resolvedDurationDays,
          planCoversAll: !isFreeConditionalOrder,
          unlockedTryoutIds: snapshotOrderTryoutIds,
          orderId: order.id,
          status: "ACTIVE",
          startsAt: now,
          endsAt,
          grantedById: admin.id,
        },
      });

      await tx.user.update({
        where: { id: order.userId },
        data: { updatedAt: now },
      });

      const conversation = await tx.conversation.upsert({
        where: { userId: order.userId },
        create: {
          userId: order.userId,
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
          senderId: admin.id,
          type: "SYSTEM",
          orderId: order.id,
          body: invoiceChatBody,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: "ORDER_APPROVED",
          targetType: "Order",
          targetId: order.id,
          meta: {
            invoiceNo: order.invoiceNo,
            userEmail: targetUser.email,
            planName: resolvedPlanName,
            totalAmount: order.totalAmount,
          },
        },
      });

      successMsg = `Pembayaran #${order.invoiceNo} disetujui! Paket "${resolvedPlanName}" telah aktif dan Invoice resmi otomatis dikirim ke Chat ${targetUser.name || targetUser.email}.`;
    });

    revalidateBillingEcosystemPaths();
    return {
      ok: true,
      message: successMsg,
    };
  } catch (err) {
    if (err instanceof BillingGuardError) {
      return { ok: false, error: err.message };
    }
    return {
      ok: false,
      error: "Terjadi kesalahan saat menyetujui pembayaran.",
    };
  }
}

export async function rejectOrderAction(input: {
  orderId: string;
  reason: string;
}): Promise<BillingActionResult> {
  try {
    const admin = await requireAdminUser();
    const reason = input.reason.trim();
    if (reason.length < 4) {
      return {
        ok: false,
        error: "Tuliskan alasan penolakan minimal 4 karakter agar jelas bagi peserta.",
      };
    }

    const now = new Date();
    let rejectedInvoiceNo = "";

    await prisma.$transaction(async (tx) => {
      // Kunci baris Order di PostgreSQL agar tidak bertabrakan dengan Admin lain yang menekan Accept
      await tx.$queryRaw`SELECT id FROM orders WHERE id = ${input.orderId} FOR UPDATE`;

      const order = await tx.order.findUnique({
        where: { id: input.orderId },
        include: {
          plan: true,
        },
      });

      if (!order) {
        throw new BillingGuardError("Data order tidak ditemukan.");
      }
      if (order.status === "PAID") {
        throw new BillingGuardError(
          `Order #${order.invoiceNo} sudah berstatus LUNAS sehingga tidak dapat ditolak.`,
        );
      }
      if (order.status !== "WAITING_VERIFICATION" && order.status !== "PENDING") {
        throw new BillingGuardError(
          `Order #${order.invoiceNo} sudah berstatus ${order.status} dan tidak dapat ditolak ulang.`,
        );
      }

      rejectedInvoiceNo = order.invoiceNo;

      const isFreeConditionalReject = order.plan
        ? !order.plan.coversAll
        : order.totalAmount === 0;
      const rejectedPlanName =
        order.plan?.name ?? order.planName ?? "Paket Premium";
      const rejectChatBody = isFreeConditionalReject
        ? [
          `Verifikasi Syarat Klaim Gratis Ditolak — #${order.invoiceNo}`,
          `Paket: ${rejectedPlanName}`,
          `Alasan: ${reason}`,
          `Silakan lengkapi bukti persyaratan sesuai ketentuan lalu ajukan klaim ulang di menu Pilihan Paket, atau balas pesan ini untuk konfirmasi ke Admin.`,
        ].join("\n")
        : [
          `Verifikasi Pembayaran Ditolak — #${order.invoiceNo}`,
          `Paket: ${rejectedPlanName}`,
          `Alasan: ${reason}`,
          `Silakan periksa kembali bukti transfer Anda atau balas pesan ini untuk konfirmasi ke Admin.`,
        ].join("\n");

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "REJECTED",
          rejectReason: reason,
          verifiedById: admin.id,
          verifiedAt: now,
        },
      });

      const conversation = await tx.conversation.upsert({
        where: { userId: order.userId },
        create: {
          userId: order.userId,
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
          senderId: admin.id,
          type: "SYSTEM",
          orderId: order.id,
          body: rejectChatBody,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: "ORDER_REJECTED",
          targetType: "Order",
          targetId: order.id,
          meta: { invoiceNo: order.invoiceNo, reason },
        },
      });
    });

    revalidateBillingEcosystemPaths();
    return {
      ok: true,
      message: `Pembayaran #${rejectedInvoiceNo} ditolak dan pemberitahuan telah dikirim ke Chat peserta.`,
    };
  } catch (err) {
    if (err instanceof BillingGuardError) {
      return { ok: false, error: err.message };
    }
    return { ok: false, error: "Gagal menolak pembayaran." };
  }
}

// =====================================================================
//  SUB-BAB 4 & DATA PENGGUNA: BERIKAN PAKET PILIHAN ADMIN SECARA LANGSUNG
// =====================================================================

export async function grantPlanDirectlyByAdminAction(input: {
  targetUserId: string;
  planId: string;
  generateInvoice: boolean;
  adminNote?: string;
  idempotencyKey?: string;
  confirmExtension?: boolean;
}): Promise<BillingActionResult> {
  try {
    const admin = await requireAdminUser();
    const now = new Date();
    const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
    const cleanIdem = input.idempotencyKey?.trim() || "";

    const plan = await prisma.plan.findUnique({
      where: { id: input.planId },
      include: {
        items: {
          where: { tryoutId: { not: null } },
          select: { tryoutId: true },
        },
      },
    });
    if (!plan) {
      return {
        ok: false,
        error: "Silakan pilih Paket Langganan terlebih dahulu.",
      };
    }

    const invoiceNo = generateSecureInvoiceNumber(now);
    const noteClean =
      input.adminNote?.trim() || "Aktivasi paket langsung oleh Admin";
    let successMsg = "";

    await prisma.$transaction(async (tx) => {
      // 1. Kunci baris User di PostgreSQL agar anti-race-condition antar tab / antar Admin
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${input.targetUserId} FOR UPDATE`;

      // 2. Cek Idempotency Key (menolak klik ganda / retry jaringan dari sesi form yang sama)
      if (cleanIdem) {
        const existingKey = await tx.rateLimitBucket.findUnique({
          where: { key: `idem:grant:${cleanIdem}` },
        });
        if (existingKey) {
          throw new BillingGuardError(
            "Permintaan pemberian paket ini sudah diproses sebelumnya (klik ganda berhasil dicegah).",
          );
        }
        await tx.rateLimitBucket.create({
          data: {
            key: `idem:grant:${cleanIdem}`,
            count: 1,
            resetAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
          },
        });
      }

      const targetUser = await tx.user.findUnique({
        where: { id: input.targetUserId },
        select: {
          id: true,
          name: true,
          email: true,
        },
      });

      if (!targetUser) {
        throw new BillingGuardError("Peserta tidak ditemukan.");
      }

      // 3. Cek apakah peserta sedang memiliki bukti pembayaran yang mengantre di Verifikasi & Invoice
      const waitingOrder = await tx.order.findFirst({
        where: {
          userId: targetUser.id,
          status: "WAITING_VERIFICATION",
        },
        select: { invoiceNo: true },
      });

      if (waitingOrder) {
        throw new BillingGuardError(
          `Peserta ini sedang memiliki bukti bayar (#${waitingOrder.invoiceNo}) yang menunggu verifikasi. Silakan klik Accept di menu Verifikasi & Invoice agar tidak terkirim dua kali.`,
        );
      }

      // 4. Cek Cooldown 5 Menit pada Subscription yang masih ACTIVE (menangkap miskomunikasi 2 Admin di waktu berdekatan)
      const recentActiveSub = await tx.subscription.findFirst({
        where: {
          userId: targetUser.id,
          status: "ACTIVE",
          createdAt: { gt: fiveMinutesAgo },
        },
        orderBy: { createdAt: "desc" },
        include: {
          plan: { select: { name: true } },
          grantedBy: { select: { name: true, email: true } },
        },
      });

      if (recentActiveSub) {
        const granterName =
          recentActiveSub.grantedBy?.name ||
          recentActiveSub.grantedBy?.email ||
          "Admin";
        const recentPlanName =
          recentActiveSub.plan?.name ??
          recentActiveSub.planName ??
          "Paket Premium";
        throw new BillingGuardError(
          `Ditahan otomatis! Peserta ini baru saja diaktifkan paket "${recentPlanName}" oleh ${granterName} kurang dari 5 menit yang lalu. Pengiriman ganda berhasil dicegah.`,
        );
      }

      // 5. Cek apakah peserta sudah Lifetime Access atau masih berstatus PRO AKTIF
      const activeSub = plan.coversAll
        ? await tx.subscription.findFirst({
          where: {
            userId: targetUser.id,
            status: "ACTIVE",
            endsAt: { gt: now },
            ...PRO_SUBSCRIPTION_WHERE,
          },
          orderBy: { endsAt: "desc" },
          include: {
            plan: { select: { name: true, durationDays: true } },
            grantedBy: { select: { name: true, email: true } },
          },
        })
        : null;

      if (
        activeSub &&
        (isLifetimeDate(activeSub.endsAt) ||
          isLifetimeDuration(
            activeSub.plan?.durationDays ?? activeSub.planDurationDays,
          ))
      ) {
        const activePlanName =
          activeSub.plan?.name ?? activeSub.planName ?? "Lifetime Access";
        throw new BillingGuardError(
          `Peserta ini sudah memiliki paket aktif "${activePlanName}" (Lifetime Access) sehingga tidak memerlukan pemberian paket tambahan.`,
        );
      }

      if (activeSub && !input.confirmExtension) {
        const granterName =
          activeSub.grantedBy?.name || activeSub.grantedBy?.email || "Admin";
        const activePlanName =
          activeSub.plan?.name ?? activeSub.planName ?? "Paket Premium";
        throw new BillingGuardError(
          `Peserta masih memiliki paket aktif "${activePlanName}" hingga ${formatBriefDateId(activeSub.endsAt)} (diaktifkan oleh ${granterName}). Centang kotak konfirmasi perpanjangan terlebih dahulu jika benar ingin menambah durasi.`,
        );
      }

      const baseStart =
        activeSub && activeSub.endsAt > now ? activeSub.endsAt : now;
      const endsAt = computeSubscriptionEndsAt(baseStart, plan.durationDays);

      let createdOrderId: string | null = null;

      if (input.generateInvoice) {
        const createdOrder = await tx.order.create({
          data: {
            invoiceNo,
            userId: targetUser.id,
            planId: plan.id,
            planName: plan.name,
            planDurationDays: plan.durationDays,
            baseAmount: plan.price,
            uniqueCode: 0,
            totalAmount: plan.price,
            status: "PAID",
            userNote: noteClean,
            verifiedById: admin.id,
            verifiedAt: now,
            expiresAt: endsAt,
          },
        });
        createdOrderId = createdOrder.id;

        const conversation = await tx.conversation.upsert({
          where: { userId: targetUser.id },
          create: {
            userId: targetUser.id,
            status: "OPEN",
            lastMessageAt: now,
          },
          update: {
            status: "OPEN",
            lastMessageAt: now,
          },
        });

        const periodLine = isLifetimeDuration(plan.durationDays)
          ? `${plan.coversAll ? "Masa Aktif Pro" : "Masa Aktif Tryout"}: Lifetime Access`
          : `${plan.coversAll ? "Masa Aktif Pro" : "Masa Aktif Tryout"}: ${formatBriefDateId(now)} s/d ${formatBriefDateId(endsAt)}`;

        const chatBody = plan.coversAll
          ? [
            `Paket Pro Diaktifkan — Invoice Resmi #${invoiceNo}`,
            `Paket: ${plan.name} (${formatPlanDurationLabel(plan.durationDays)})`,
            `Nominal: ${formatIdrCurrency(plan.price)}`,
            periodLine,
            `Catatan: ${noteClean}`,
          ].join("\n")
          : [
            `Klaim Akses Gratis Disetujui — #${invoiceNo}`,
            `Paket: ${plan.name} (${formatPlanDurationLabel(plan.durationDays)})`,
            periodLine,
            `Catatan: ${noteClean}`,
          ].join("\n");

        await tx.message.create({
          data: {
            conversationId: conversation.id,
            senderId: admin.id,
            type: "SYSTEM",
            orderId: createdOrder.id,
            body: chatBody,
          },
        });
      }

      const snapshotGrantTryoutIds = !plan.coversAll
        ? plan.items
            .map((it) => it.tryoutId)
            .filter((id): id is string => Boolean(id))
        : [];

      await tx.subscription.create({
        data: {
          userId: targetUser.id,
          planId: plan.id,
          planName: plan.name,
          planDurationDays: plan.durationDays,
          planCoversAll: plan.coversAll,
          unlockedTryoutIds: snapshotGrantTryoutIds,
          orderId: createdOrderId,
          status: "ACTIVE",
          startsAt: now,
          endsAt,
          grantedById: admin.id,
        },
      });

      await tx.user.update({
        where: { id: targetUser.id },
        data: { updatedAt: now },
      });

      await tx.auditLog.create({
        data: {
          actorId: admin.id,
          action: "PLAN_GRANTED_BY_ADMIN",
          targetType: "User",
          targetId: targetUser.id,
          meta: {
            email: targetUser.email,
            planName: plan.name,
            durationDays: plan.durationDays,
            isExtension: Boolean(activeSub),
            invoiceGenerated: input.generateInvoice,
            invoiceNo: input.generateInvoice ? invoiceNo : null,
          },
        },
      });

      successMsg = input.generateInvoice
        ? `Paket "${plan.name}" berhasil diaktifkan untuk ${targetUser.name || targetUser.email} beserta Invoice #${invoiceNo} yang telah dikirim ke Chat.`
        : `Paket "${plan.name}" berhasil diaktifkan untuk ${targetUser.name || targetUser.email} (tanpa cetak invoice).`;
    });

    revalidateBillingEcosystemPaths();
    return {
      ok: true,
      message: successMsg,
    };
  } catch (err) {
    if (err instanceof BillingGuardError) {
      return { ok: false, error: err.message };
    }
    return {
      ok: false,
      error: "Gagal memberikan paket langganan ke peserta.",
    };
  }
}
