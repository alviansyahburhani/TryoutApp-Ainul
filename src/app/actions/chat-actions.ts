"use server";

import { revalidatePath } from "next/cache";
import { requireAdminUser, requireAuthUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import {
  deleteFilesFromStorage,
  extractProofOwnerTag,
  isProofUrlStampedForUser,
  isTrustedStorageUrl,
} from "@/lib/storage";
import {
  findPriorityChatOrderForUser,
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

    if (cleanAttachment && sender.role === "PARTICIPANT") {
      if (
        cleanAttachment.startsWith("/uploads/") &&
        !cleanAttachment.startsWith("/uploads/proofs/")
      ) {
        return {
          ok: false,
          error: "Kategori lampiran gambar peserta tidak diizinkan.",
        };
      }

      const fileTag = extractProofOwnerTag(cleanAttachment);
      if (fileTag && !isProofUrlStampedForUser(sender.id, cleanAttachment)) {
        return {
          ok: false,
          error: "Lampiran gambar bukan berasal dari unggahan akun Anda.",
        };
      }
      if (!fileTag) {
        const [otherOrderCount, otherMsgCount] = await Promise.all([
          prisma.order.count({
            where: { proofUrl: cleanAttachment, userId: { not: sender.id } },
          }),
          prisma.message.count({
            where: {
              attachmentUrl: cleanAttachment,
              conversation: { userId: { not: sender.id } },
            },
          }),
        ]);
        if (otherOrderCount > 0 || otherMsgCount > 0) {
          return {
            ok: false,
            error: "Lampiran gambar tidak dapat digunakan.",
          };
        }
      }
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

      // Kolom chat murni untuk percakapan & konsultasi (tidak pernah menebak/menimpa bukti pesanan Pro maupun Klaim Gratis).
      const msgType: "TEXT" | "IMAGE" = cleanAttachment ? "IMAGE" : "TEXT";

      const created = await tx.message.create({
        data: {
          conversationId: conversation.id,
          senderId: sender.id,
          type: msgType,
          body: cleanBody || null,
          attachmentUrl: cleanAttachment,
          orderId: null,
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
      findPriorityChatOrderForUser(participantUserId, now),
    ]);

    if (fullMsg) {
      await markConversationMessagesRead({
        conversationId: fullMsg.conversationId,
        viewerRole: sender.role,
      });
    }

    revalidatePath("/dashboard", "layout");
    revalidatePath("/dashboard/chat");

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
      autoAttachedInvoiceNo: null,
      messageItem,
      updatedActiveOrder: latestActiveOrder,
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
}): Promise<{ ok: boolean; deletedFilesCount?: number; error?: string }> {
  await requireAdminUser();

  const participantUserId = input.participantUserId.trim();
  if (!participantUserId) {
    return { ok: false, error: "ID peserta tidak valid." };
  }

  const conversation = await prisma.conversation.findUnique({
    where: { userId: participantUserId },
    select: {
      id: true,
      messages: {
        where: { attachmentUrl: { not: null } },
        select: { attachmentUrl: true },
      },
    },
  });

  if (!conversation) {
    return { ok: true, deletedFilesCount: 0 };
  }

  const now = new Date();
  // Lindungi file bukti bayar pada Order Pro Lunas (totalAmount > 0), Order yang masih diproses,
  // serta Klaim Gratis yang masa aktifnya masih berjalan (endsAt > now).
  const protectedOrders = await prisma.order.findMany({
    where: {
      userId: participantUserId,
      proofUrl: { not: null },
      OR: [
        { status: { in: ["WAITING_VERIFICATION", "PENDING"] } },
        { status: "PAID", totalAmount: { gt: 0 } },
        {
          status: "PAID",
          totalAmount: 0,
          subscription: { status: "ACTIVE", endsAt: { gt: now } },
        },
      ],
    },
    select: { proofUrl: true },
  });

  const protectedUrls = new Set(
    protectedOrders
      .map((o) => (o.proofUrl ?? "").trim())
      .filter(Boolean),
  );

  const deletableAttachments = Array.from(
    new Set(
      conversation.messages
        .map((m) => (m.attachmentUrl ?? "").trim())
        .filter((url) => Boolean(url) && !protectedUrls.has(url)),
    ),
  );

  // Kosongkan referensi proofUrl pada order lama yang tidak lagi dilindungi bila filenya ikut dibersihkan
  if (deletableAttachments.length > 0) {
    await prisma.order.updateMany({
      where: {
        userId: participantUserId,
        proofUrl: { in: deletableAttachments },
      },
      data: { proofUrl: null },
    });
  }

  // Hapus percakapan dari Inbox beserta file fisik lampiran di storage VPS
  await prisma.conversation.delete({
    where: { id: conversation.id },
  });

  if (deletableAttachments.length > 0) {
    await deleteFilesFromStorage(deletableAttachments);
  }

  revalidatePath("/dashboard/chat");
  revalidatePath("/dashboard/chat/konsultasi");

  return { ok: true, deletedFilesCount: deletableAttachments.length };
}
