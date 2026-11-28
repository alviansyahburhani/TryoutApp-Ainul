import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

/**
 * Mengambil data user yang sedang login dari database beserta status langganan aktifnya.
 * Otomatis mengarahkan ke /login jika belum masuk atau akun di-ban.
 */
export async function requireAuthUser() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const now = new Date();
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      isBanned: true,
      gender: true,
      whatsapp: true,
      domicile: true,
      institution: true,
      profileCompletedAt: true,
      subscriptions: {
        where: {
          status: "ACTIVE",
          endsAt: { gt: now },
        },
        orderBy: { endsAt: "desc" },
        take: 1,
        select: {
          id: true,
          startsAt: true,
          endsAt: true,
          plan: {
            select: { name: true, durationDays: true },
          },
        },
      },
      _count: {
        select: {
          attempts: true,
        },
      },
    },
  });

  if (!user || user.isBanned) {
    redirect("/login");
  }

  return {
    ...user,
    activeSubscription: user.subscriptions[0] ?? null,
    isPremium: user.role === "ADMIN" || user.subscriptions.length > 0,
  };
}

/**
 * Guard khusus halaman atau Server Action yang hanya boleh diakses oleh ADMIN.
 */
export async function requireAdminUser() {
  const user = await requireAuthUser();
  if (user.role !== "ADMIN") {
    redirect("/dashboard");
  }
  return user;
}
