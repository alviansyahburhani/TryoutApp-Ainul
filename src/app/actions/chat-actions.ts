"use server";

import { revalidatePath } from "next/cache";
import { requireAdminUser, requireAuthUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { isTrustedStorageUrl } from "@/lib/storage";
import {
  mapDbOrderToAdminOrderItem,
  markConversationMessagesRead,
  ORDER_INCLUDE_FOR_CHAT,
} from "@/lib/chat-server-data";
import type { AdminOrderItem } from "@/components/billing/billing-types";
import type { ChatMessageItem } from "@/components/chat/chat-types";

export type SendChatMessageResult = {
  ok: boolean;
  error?: string;
  autoAttachedInvoiceNo?: string | null;
  messageItem?: ChatMessageItem;
  updatedActiveOrder?: AdminOrderItem | null;
};

export async function sendChatMessageAction(input: {
  targetUserId?: string;
  body?: string;
  attachmentUrl?: string | null;
}): Promise<SendChatMessageResult> {
  try {
    const sender = await requireAuthUser();

    const rl = await rateLimit(`chat-send:${sender.id}`, 20, 60);
    if (!rl.success) {
      return {
        ok: false,
        error: "Pengiriman pesan terlalu cepat. Silakan tunggu sebentar.",
      };
    }

    const cleanBody = (input.body ?? "").trim().slice(0, 4000);
    const cleanAttachment = (input.attachmentUrl ?? "").trim() || null;

    if (cleanAttachment && !isTrustedStorageUrl(cleanAttachment)) {
      return {
        ok: false,
        error: "URL lampiran gambar tidak valid.",
      };
    }

    if (!cleanBody && !cleanAttachment) {
      return {
        ok: false,
        error: "Tulis pesan atau pilih gambar terlebih dahulu sebelum mengirim.",
      };
    }

    const participantUserId =
      sender.role === "ADMIN" ? (input.targetUserId ?? "").trim() : sender.id;

    if (!participantUserId) {
      return {
        ok: false,
        error: "Pilih percakapan peserta terlebih dahulu.",
      };
    }

    const now = new Date();
    let autoAttachedInvoiceNo: string | null = null;
    let createdMessageId = "";

    await prisma.$transaction(async (tx) => {
      if (sender.role === "ADMIN") {
        const exists = await tx.user.findFirst({
          where: { id: participantUserId, role: "PARTICIPANT" },
          select: { id: true },
        });
        if (!exists) {
          throw new Error("TARGET_NOT_FOUND");
        }
      }

      await tx.order.updateMany({
        where: {
          userId: participantUserId,
          status: "PENDING",
          expiresAt: { lte: now },
        },
        data: { status: "EXPIRED" },
      });

      const conversation = await tx.conversation.upsert({
        where: { userId: participantUserId },
        create: {
          userId: participantUserId,
          status: "OPEN",
          lastMessageAt: now,
        },
        update: {
          status: "OPEN",
          lastMessageAt: now,
        },
      });

      let msgType: "TEXT" | "IMAGE" | "PAYMENT_PROOF" = cleanAttachment
        ? "IMAGE"
        : "TEXT";
      let linkedOrderId: string | null = null;

      // Deteksi otomatis Bukti Pembayaran jika Peserta mengirim foto saat ada pesanan aktif
      if (sender.role === "PARTICIPANT" && cleanAttachment) {
        const activeOrder = await tx.order.findFirst({
          where: {
            userId: sender.id,
            OR: [
              { status: "PENDING", expiresAt: { gt: now } },
              { status: "WAITING_VERIFICATION" },
            ],
          },
          orderBy: { createdAt: "desc" },
        });

        if (activeOrder) {
          await tx.order.update({
            where: { id: activeOrder.id },
            data: {
              status: "WAITING_VERIFICATION",
              proofUrl: cleanAttachment,
              proofUploadedAt: now,
              userNote: cleanBody || activeOrder.userNote,
            },
          });
          msgType = "PAYMENT_PROOF";
          linkedOrderId = activeOrder.id;
          autoAttachedInvoiceNo = activeOrder.invoiceNo;
        } else {
          const recentCutoff = new Date(now.getTime() - 48 * 60 * 60 * 1000);
          const recentRejectedOrder = await tx.order.findFirst({
            where: {
              userId: sender.id,
              status: "REJECTED",
              updatedAt: { gte: recentCutoff },
            },
            orderBy: { updatedAt: "desc" },
          });

          if (recentRejectedOrder) {
            await tx.order.update({
              where: { id: recentRejectedOrder.id },
              data: {
                status: "WAITING_VERIFICATION",
                proofUrl: cleanAttachment,
                proofUploadedAt: now,
                rejectReason: null,
                userNote: cleanBody || recentRejectedOrder.userNote,
              },
            });
            msgType = "PAYMENT_PROOF";
            linkedOrderId = recentRejectedOrder.id;
            autoAttachedInvoiceNo = recentRejectedOrder.invoiceNo;
          }
        }
      }

      const created = await tx.message.create({
        data: {
          conversationId: conversation.id,
          senderId: sender.id,
          type: msgType,
          body: cleanBody || null,
          attachmentUrl: cleanAttachment,
          orderId: linkedOrderId,
        },
      });

      createdMessageId = created.id;
    });

    const [fullMsg, latestActiveOrder] = await Promise.all([
      prisma.message.findUnique({
        where: { id: createdMessageId },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              image: true,
            },
          },
          order: {
            include: ORDER_INCLUDE_FOR_CHAT,
          },
        },
      }),
      prisma.order.findFirst({
        where: {
          userId: participantUserId,
          OR: [
            { status: "WAITING_VERIFICATION" },
            { status: "PENDING", expiresAt: { gt: now } },
          ],
        },
        orderBy: { createdAt: "desc" },
        include: ORDER_INCLUDE_FOR_CHAT,
      }),
    ]);

    if (fullMsg) {
      await markConversationMessagesRead({
        conversationId: fullMsg.conversationId,
        viewerRole: sender.role,
      });
    }

    revalidatePath("/dashboard", "layout");
    revalidatePath("/dashboard/chat");
    if (autoAttachedInvoiceNo) {
      revalidatePath("/dashboard/billing", "layout");
    }

    const messageItem: ChatMessageItem | undefined = fullMsg
      ? {
          id: fullMsg.id,
          conversationId: fullMsg.conversationId,
          senderId: fullMsg.senderId,
          senderName:
            fullMsg.sender.name ||
            (fullMsg.sender.role === "ADMIN"
              ? "Tim Admin & Mentor"
              : fullMsg.sender.email),
          senderRole: fullMsg.sender.role,
          senderImage: fullMsg.sender.image ?? null,
          type: fullMsg.type,
          body: fullMsg.body,
          attachmentUrl: fullMsg.attachmentUrl,
          orderId: fullMsg.orderId,
          order: fullMsg.order
            ? mapDbOrderToAdminOrderItem(fullMsg.order)
            : null,
          readAtIso: fullMsg.readAt ? fullMsg.readAt.toISOString() : null,
          createdAtIso: fullMsg.createdAt.toISOString(),
        }
      : undefined;

    return {
      ok: true,
      autoAttachedInvoiceNo,
      messageItem,
      updatedActiveOrder: latestActiveOrder
        ? mapDbOrderToAdminOrderItem(latestActiveOrder)
        : null,
    };
  } catch (err) {
    if (err instanceof Error && err.message === "TARGET_NOT_FOUND") {
      return { ok: false, error: "Data peserta tidak ditemukan." };
    }
    return {
      ok: false,
      error: "Gagal mengirim pesan. Periksa koneksi internet Anda lalu coba lagi.",
    };
  }
}

export async function deleteAdminChatInboxAction(input: {
  participantUserId: string;
}): Promise<{ ok: boolean; error?: string }> {
  await requireAdminUser();

  const participantUserId = input.participantUserId.trim();
  if (!participantUserId) {
    return { ok: false, error: "ID peserta tidak valid." };
  }

  const conversation = await prisma.conversation.findUnique({
    where: { userId: participantUserId },
    select: { id: true },
  });

  if (!conversation) {
    return { ok: true };
  }

  // Hapus percakapan dari Inbox (beserta pesan-pesannya), sementara data Order & proofUrl tetap aman di tabel Order
  await prisma.conversation.delete({
    where: { id: conversation.id },
  });

  revalidatePath("/dashboard/chat");
  revalidatePath("/dashboard/chat/konsultasi");

  return { ok: true };
}
