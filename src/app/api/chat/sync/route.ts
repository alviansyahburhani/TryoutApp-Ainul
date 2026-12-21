import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { PRO_SUBSCRIPTION_WHERE } from "@/lib/subscription-access";
import {
  getTotalUnreadChatsCount,
  loadAdminChatWorkspaceData,
  loadParticipantChatRoomData,
} from "@/lib/chat-server-data";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const selectedUserId = searchParams.get("userId")?.trim() || null;
    const markRead = searchParams.get("markRead") !== "0";

    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isBanned: true,
        subscriptions: {
          where: {
            status: "ACTIVE",
            endsAt: { gt: new Date() },
            ...PRO_SUBSCRIPTION_WHERE,
          },
          orderBy: { endsAt: "desc" },
          take: 1,
          select: {
            planName: true,
            plan: { select: { name: true } },
          },
        },
      },
    });

    if (!dbUser || dbUser.isBanned) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }

    if (dbUser.role === "ADMIN") {
      const workspace = await loadAdminChatWorkspaceData({
        adminId: dbUser.id,
        adminName: dbUser.name || "Admin",
        requestedUserId: selectedUserId,
        markRead,
      });
      const totalUnread = await getTotalUnreadChatsCount({
        userId: dbUser.id,
        role: "ADMIN",
      });

      return NextResponse.json({
        ok: true,
        role: "ADMIN",
        unreadCounts: { totalUnread },
        workspace,
      });
    }

    const activeSub = dbUser.subscriptions[0] ?? null;
    const room = await loadParticipantChatRoomData({
      userId: dbUser.id,
      userName: dbUser.name || "Peserta",
      isPremium: Boolean(activeSub),
      activePlanName: activeSub?.plan?.name ?? activeSub?.planName ?? null,
      markRead,
    });
    const totalUnread = await getTotalUnreadChatsCount({
      userId: dbUser.id,
      role: "PARTICIPANT",
    });

    return NextResponse.json({
      ok: true,
      role: "PARTICIPANT",
      unreadCounts: { totalUnread },
      room,
    });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
