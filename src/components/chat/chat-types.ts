import type { AdminOrderItem } from "@/components/billing/billing-types";

export type ChatMessageItem = {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: "ADMIN" | "PARTICIPANT";
  senderImage: string | null;
  type: "TEXT" | "IMAGE" | "PAYMENT_PROOF" | "SYSTEM";
  body: string | null;
  attachmentUrl: string | null;
  orderId: string | null;
  order: AdminOrderItem | null;
  readAtIso: string | null;
  createdAtIso: string;
  optimistic?: boolean;
};

export type AdminConversationSummary = {
  conversationId: string;
  userId: string;
  userName: string;
  userEmail: string;
  userImage: string | null;
  userWhatsapp: string | null;
  userInstitution: string | null;
  isPremium: boolean;
  activePlanName: string | null;
  finishedTryoutsCount: number;
  highestTryoutScore: number | null;
  averageTryoutScore: number | null;
  lastMessageAtIso: string;
  lastMessagePreview: string;
  lastMessageType: "TEXT" | "IMAGE" | "PAYMENT_PROOF" | "SYSTEM" | null;
  unreadCount: number;
  activeOrder: AdminOrderItem | null;
  latestPaidOrder: AdminOrderItem | null;
};

export type ParticipantChatInitialData = {
  currentUserId: string;
  currentUserName: string;
  isPremium: boolean;
  activePlanName: string | null;
  conversationId: string | null;
  messages: ChatMessageItem[];
  activeOrder: AdminOrderItem | null;
};

export type AdminChatInitialData = {
  currentAdminId: string;
  currentAdminName: string;
  conversations: AdminConversationSummary[];
  selectedUserId: string | null;
  selectedMessages: ChatMessageItem[];
};

export function formatChatTimeShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatChatDayDivider(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) return "Hari Ini";

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate();
  if (isYesterday) return "Kemarin";

  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function formatRelativeChatListTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const diffSec = Math.max(0, Math.floor((now.getTime() - d.getTime()) / 1000));
  if (diffSec < 45) return "Baru saja";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt`;
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
  });
}

export function getChatInitials(name: string | null, email?: string): string {
  const source = (name || email || "U").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function dedupeMessagesById(
  items: ChatMessageItem[],
): ChatMessageItem[] {
  const map = new Map<string, ChatMessageItem>();
  for (const item of items) {
    map.set(item.id, item);
  }
  return Array.from(map.values());
}

export function replaceOptimisticMessage(
  prev: ChatMessageItem[],
  tempId: string,
  realMessage: ChatMessageItem,
): ChatMessageItem[] {
  const withoutTemp = prev.filter((m) => m.id !== tempId);
  const alreadyExists = withoutTemp.some((m) => m.id === realMessage.id);
  const merged = alreadyExists
    ? withoutTemp.map((m) => (m.id === realMessage.id ? realMessage : m))
    : [...withoutTemp, realMessage];
  return dedupeMessagesById(merged);
}
