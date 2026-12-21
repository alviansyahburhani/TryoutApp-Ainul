import { prisma } from "@/lib/prisma";
import { PRO_SUBSCRIPTION_WHERE } from "@/lib/subscription-access";
import { syncExpiredBillingRecords } from "@/lib/billing-domain";
import type { AdminOrderItem } from "@/components/billing/billing-types";
import type {
  AdminChatInitialData,
  AdminConversationSummary,
  ChatMessageItem,
  ParticipantChatInitialData,
} from "@/components/chat/chat-types";

export const ORDER_INCLUDE_FOR_CHAT = {
  user: {
    select: {
      id: true,
      name: true,
      email: true,
      whatsapp: true,
      institution: true,
    },
  },
  plan: {
    select: { id: true, name: true, durationDays: true },
  },
  paymentMethod: {
    select: {
      name: true,
      accountName: true,
      accountNumber: true,
      qrisImageUrl: true,
      instructions: true,
    },
  },
  verifiedBy: {
    select: { name: true, email: true },
  },
  subscription: {
    select: { startsAt: true, endsAt: true },
  },
} as const;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapDbOrderToAdminOrderItem(o: any): AdminOrderItem {
  return {
    id: o.id,
    invoiceNo: o.invoiceNo,
    status: o.status,
    baseAmount: o.baseAmount,
    totalAmount: o.totalAmount,
    proofUrl: o.proofUrl,
    proofUploadedAtIso: o.proofUploadedAt
      ? new Date(o.proofUploadedAt).toISOString()
      : null,
    userNote: o.userNote,
    rejectReason: o.rejectReason,
    createdAtIso: new Date(o.createdAt).toISOString(),
    verifiedAtIso: o.verifiedAt ? new Date(o.verifiedAt).toISOString() : null,
    expiresAtIso: new Date(o.expiresAt).toISOString(),
    userId: o.user.id,
    userName: o.user.name || "Peserta",
    userEmail: o.user.email,
    userWhatsapp: o.user.whatsapp ?? null,
    userInstitution: o.user.institution ?? null,
    planId: o.plan?.id ?? o.planId ?? "",
    planName: o.plan?.name ?? o.planName ?? "Paket Premium",
    planDurationDays: o.plan?.durationDays ?? o.planDurationDays ?? 30,
    paymentMethodName: o.paymentMethod?.name ?? null,
    paymentAccountName: o.paymentMethod?.accountName ?? null,
    paymentAccountNumber: o.paymentMethod?.accountNumber ?? null,
    paymentQrisImageUrl: o.paymentMethod?.qrisImageUrl ?? null,
    paymentInstructions: o.paymentMethod?.instructions ?? null,
    verifiedByName: o.verifiedBy?.name || o.verifiedBy?.email || null,
    subscriptionStartsAtIso: o.subscription?.startsAt
      ? new Date(o.subscription.startsAt).toISOString()
      : null,
    subscriptionEndsAtIso: o.subscription?.endsAt
      ? new Date(o.subscription.endsAt).toISOString()
      : null,
  };
}

export async function getTotalUnreadChatsCount(params: {
  userId: string;
  role: "ADMIN" | "PARTICIPANT";
}): Promise<number> {
  return prisma.message.count({
    where:
      params.role === "ADMIN"
        ? {
            readAt: null,
            sender: { role: "PARTICIPANT" },
          }
        : {
            readAt: null,
            conversation: { userId: params.userId },
            sender: { role: "ADMIN" },
          },
  });
}

export async function markConversationMessagesRead(params: {
  conversationId: string;
  viewerRole: "ADMIN" | "PARTICIPANT";
}): Promise<void> {
  const oppositeRole = params.viewerRole === "ADMIN" ? "PARTICIPANT" : "ADMIN";
  await prisma.message.updateMany({
    where: {
      conversationId: params.conversationId,
      readAt: null,
      sender: { role: oppositeRole },
    },
    data: { readAt: new Date() },
  });
}

async function fetchConversationMessages(
  conversationId: string,
): Promise<ChatMessageItem[]> {
  // Ambil 250 pesan TERBARU (desc), lalu balik ke urutan kronologis (asc)
  const dbMessagesDesc = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "desc" },
    take: 250,
    include: {
      sender: {
        select: { id: true, name: true, email: true, role: true, image: true },
      },
      order: {
        include: ORDER_INCLUDE_FOR_CHAT,
      },
    },
  });

  const dbMessages = dbMessagesDesc.reverse();

  return dbMessages.map((m) => ({
    id: m.id,
    conversationId: m.conversationId,
    senderId: m.senderId,
    senderName:
      m.sender.name ||
      (m.sender.role === "ADMIN" ? "Tim Admin & Mentor" : m.sender.email),
    senderRole: m.sender.role,
    senderImage: m.sender.image ?? null,
    type: m.type,
    body: m.body,
    attachmentUrl: m.attachmentUrl,
    orderId: m.orderId,
    order: m.order ? mapDbOrderToAdminOrderItem(m.order) : null,
    readAtIso: m.readAt ? m.readAt.toISOString() : null,
    createdAtIso: m.createdAt.toISOString(),
  }));
}

export async function loadParticipantChatRoomData(params: {
  userId: string;
  userName: string;
  isPremium: boolean;
  activePlanName?: string | null;
  markRead?: boolean;
}): Promise<ParticipantChatInitialData> {
  const now = new Date();
  await syncExpiredBillingRecords(params.userId, now);

  const [conversation, activeDbOrder] = await Promise.all([
    prisma.conversation.findUnique({
      where: { userId: params.userId },
      select: { id: true },
    }),
    prisma.order.findFirst({
      where: {
        userId: params.userId,
        OR: [
          { status: "WAITING_VERIFICATION" },
          { status: "PENDING", expiresAt: { gt: now } },
        ],
      },
      orderBy: { createdAt: "desc" },
      include: ORDER_INCLUDE_FOR_CHAT,
    }),
  ]);

  if (conversation && params.markRead !== false) {
    await markConversationMessagesRead({
      conversationId: conversation.id,
      viewerRole: "PARTICIPANT",
    });
  }

  const messages = conversation
    ? await fetchConversationMessages(conversation.id)
    : [];

  return {
    currentUserId: params.userId,
    currentUserName: params.userName,
    isPremium: params.isPremium,
    activePlanName: params.activePlanName ?? null,
    conversationId: conversation?.id ?? null,
    messages,
    activeOrder: activeDbOrder ? mapDbOrderToAdminOrderItem(activeDbOrder) : null,
  };
}

export async function loadAdminChatWorkspaceData(params: {
  adminId: string;
  adminName: string;
  requestedUserId?: string | null;
  markRead?: boolean;
}): Promise<AdminChatInitialData> {
  const now = new Date();
  await syncExpiredBillingRecords(undefined, now);

  if (params.requestedUserId) {
    const targetParticipant = await prisma.user.findFirst({
      where: { id: params.requestedUserId, role: "PARTICIPANT" },
      select: { id: true },
    });
    if (targetParticipant) {
      await prisma.conversation.upsert({
        where: { userId: targetParticipant.id },
        create: {
          userId: targetParticipant.id,
          status: "OPEN",
          lastMessageAt: now,
        },
        update: {},
      });
    }
  }

  const dbConversations = await prisma.conversation.findMany({
    where: params.requestedUserId
      ? {
          OR: [
            { messages: { some: {} } },
            { userId: params.requestedUserId },
          ],
        }
      : {
          messages: { some: {} },
        },
    orderBy: { lastMessageAt: "desc" },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          image: true,
          whatsapp: true,
          institution: true,
          subscriptions: {
            where: {
              status: "ACTIVE",
              endsAt: { gt: now },
              ...PRO_SUBSCRIPTION_WHERE,
            },
            orderBy: { endsAt: "desc" },
            take: 1,
            select: {
              planName: true,
              plan: { select: { name: true } },
            },
          },
          orders: {
            orderBy: { createdAt: "desc" },
            take: 5,
            include: ORDER_INCLUDE_FOR_CHAT,
          },
          attempts: {
            where: { status: "FINISHED", score: { not: null } },
            select: { score: true },
          },
        },
      },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          body: true,
          type: true,
          createdAt: true,
        },
      },
      _count: {
        select: {
          messages: {
            where: {
              readAt: null,
              sender: { role: "PARTICIPANT" },
            },
          },
        },
      },
    },
  });

  const summaries: AdminConversationSummary[] = [];

  for (const conv of dbConversations) {
    const lastMsg = conv.messages[0] ?? null;
    const activeSub = conv.user.subscriptions[0] ?? null;

    const activeDbOrd =
      conv.user.orders.find(
        (o) =>
          o.status === "WAITING_VERIFICATION" ||
          (o.status === "PENDING" && o.expiresAt > now),
      ) ?? null;

    const latestPaidDbOrd =
      conv.user.orders.find((o) => o.status === "PAID") ?? null;

    const isRequested = conv.userId === params.requestedUserId;

    if (!lastMsg && !activeDbOrd && !isRequested) {
      continue;
    }

    let previewText = "Belum ada percakapan";
    if (lastMsg?.type === "PAYMENT_PROOF") {
      if (lastMsg.body?.startsWith("Klaim Akses Tryout Gratis")) {
        previewText = lastMsg.body.split("\n")[0];
      } else {
        previewText = lastMsg.body
          ? `Bukti Bayar: ${lastMsg.body.split("\n")[0]}`
          : "Mengirim foto bukti pembayaran";
      }
    } else if (lastMsg?.type === "IMAGE") {
      previewText = lastMsg.body
        ? `Foto: ${lastMsg.body}`
        : "Mengirim lampiran foto";
    } else if (lastMsg?.body) {
      previewText = lastMsg.body.split("\n")[0];
    }

    const scores = conv.user.attempts
      .map((a) => a.score)
      .filter((s): s is number => typeof s === "number");

    const finishedTryoutsCount = scores.length;
    const highestTryoutScore =
      scores.length > 0 ? Math.round(Math.max(...scores)) : null;
    const averageTryoutScore =
      scores.length > 0
        ? Math.round(scores.reduce((acc, v) => acc + v, 0) / scores.length)
        : null;

    const effectiveLastAt = lastMsg ? lastMsg.createdAt : conv.lastMessageAt;

    summaries.push({
      conversationId: conv.id,
      userId: conv.userId,
      userName: conv.user.name || "Peserta",
      userEmail: conv.user.email,
      userImage: conv.user.image ?? null,
      userWhatsapp: conv.user.whatsapp ?? null,
      userInstitution: conv.user.institution ?? null,
      isPremium: Boolean(activeSub),
      activePlanName: activeSub?.plan?.name ?? activeSub?.planName ?? null,
      finishedTryoutsCount,
      highestTryoutScore,
      averageTryoutScore,
      lastMessageAtIso: effectiveLastAt.toISOString(),
      lastMessagePreview: previewText,
      lastMessageType: lastMsg?.type ?? null,
      unreadCount: conv._count.messages,
      activeOrder: activeDbOrd ? mapDbOrderToAdminOrderItem(activeDbOrd) : null,
      latestPaidOrder: latestPaidDbOrd
        ? mapDbOrderToAdminOrderItem(latestPaidDbOrd)
        : null,
    });
  }

  summaries.sort(
    (a, b) =>
      new Date(b.lastMessageAtIso).getTime() -
      new Date(a.lastMessageAtIso).getTime(),
  );

  const selectedConv = params.requestedUserId
    ? (summaries.find((s) => s.userId === params.requestedUserId) ?? null)
    : null;

  let selectedMessages: ChatMessageItem[] = [];

  if (selectedConv) {
    if (params.markRead !== false && selectedConv.unreadCount > 0) {
      await markConversationMessagesRead({
        conversationId: selectedConv.conversationId,
        viewerRole: "ADMIN",
      });
      selectedConv.unreadCount = 0;
    }
    selectedMessages = await fetchConversationMessages(
      selectedConv.conversationId,
    );
  }

  return {
    currentAdminId: params.adminId,
    currentAdminName: params.adminName,
    conversations: summaries,
    selectedUserId: selectedConv?.userId ?? null,
    selectedMessages,
  };
}
