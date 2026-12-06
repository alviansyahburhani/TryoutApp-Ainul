import type { Metadata } from "next";
import { requireAuthUser } from "@/lib/auth-guard";
import {
  loadAdminChatWorkspaceData,
  loadParticipantChatRoomData,
} from "@/lib/chat-server-data";
import { AdminSupportChat } from "@/components/chat/admin-support-chat";
import { ParticipantSupportChat } from "@/components/chat/participant-support-chat";

export const metadata: Metadata = {
  title: "Chat & Konsultasi | ABDI Institute",
  description:
    "Ruang chat terpadu untuk konfirmasi pembayaran, bantuan Admin, dan konsultasi materi bersama Mentor ABDI Institute.",
};

export const dynamic = "force-dynamic";

export default async function DashboardUnifiedChatPage({
  searchParams,
}: {
  searchParams: Promise<{ userId?: string }>;
}) {
  const user = await requireAuthUser();
  const sp = await searchParams;
  const requestedUserId = sp?.userId?.trim() || null;

  if (user.role === "ADMIN") {
    const workspace = await loadAdminChatWorkspaceData({
      adminId: user.id,
      adminName: user.name || "Admin",
      requestedUserId,
      markRead: Boolean(requestedUserId),
    });

    return (
      <AdminSupportChat
        initialData={workspace}
        initialMobileOpenThread={Boolean(requestedUserId)}
      />
    );
  }

  const room = await loadParticipantChatRoomData({
    userId: user.id,
    userName: user.name || "Peserta",
    isPremium: user.isPremium,
    activePlanName: user.activeSubscription?.plan.name ?? null,
    markRead: true,
  });

  return <ParticipantSupportChat initialData={room} />;
}
