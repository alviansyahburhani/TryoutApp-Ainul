import { prisma } from "@/lib/prisma";
import { syncExpiredBillingRecords } from "@/lib/billing-domain";
import { PRO_SUBSCRIPTION_WHERE } from "@/lib/subscription-access";
import type { DashboardUserSummary } from "@/components/dashboard-shell";
import {
  isLifetimeDate,
  isLifetimeDuration,
  type AdminOrderItem,
  type AdminPaymentMethodItem,
  type AdminPlanItem,
  type BillingSummaryStats,
  type ParticipantActiveSubData,
  type ParticipantOptionItem,
  type PlanTryoutOptionItem,
} from "@/components/billing/billing-types";

export async function loadAdminBillingData(): Promise<{
  summary: BillingSummaryStats;
  orders: AdminOrderItem[];
  plans: AdminPlanItem[];
  methods: AdminPaymentMethodItem[];
  participants: ParticipantOptionItem[];
  tryoutOptions: PlanTryoutOptionItem[];
}> {
  const now = new Date();
  await syncExpiredBillingRecords(undefined, now);

  const [dbOrders, dbPlans, dbMethods, dbParticipants, dbTryouts] =
    await Promise.all([
    prisma.order.findMany({
      orderBy: [{ createdAt: "desc" }],
      include: {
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
      },
    }),
    prisma.plan.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: {
        items: {
          where: { tryoutId: { not: null } },
          select: {
            tryoutId: true,
            tryout: { select: { title: true } },
          },
        },
        _count: { select: { orders: true, subscriptions: true } },
      },
    }),
    prisma.paymentMethod.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: {
        _count: { select: { orders: true } },
      },
    }),
    prisma.user.findMany({
      where: { role: "PARTICIPANT", isBanned: false },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        whatsapp: true,
        subscriptions: {
          where: {
            status: "ACTIVE",
            endsAt: { gt: now },
            ...PRO_SUBSCRIPTION_WHERE,
          },
          orderBy: { endsAt: "desc" },
          take: 1,
          select: {
            createdAt: true,
            endsAt: true,
            planName: true,
            planDurationDays: true,
            plan: { select: { name: true, durationDays: true } },
            grantedBy: { select: { name: true, email: true } },
          },
        },
        orders: {
          where: { status: "WAITING_VERIFICATION" },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { invoiceNo: true },
        },
      },
    }),
    prisma.tryout.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        title: true,
        category: true,
        isPublished: true,
        _count: { select: { questions: true } },
      },
    }),
  ]);

  const sortedOrders = [...dbOrders].sort((a, b) => {
    const aWait = a.status === "WAITING_VERIFICATION" ? 1 : 0;
    const bWait = b.status === "WAITING_VERIFICATION" ? 1 : 0;
    if (aWait !== bWait) return bWait - aWait;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });

  const orders: AdminOrderItem[] = sortedOrders.map((o) => ({
    id: o.id,
    invoiceNo: o.invoiceNo,
    status: o.status,
    baseAmount: o.baseAmount,
    totalAmount: o.totalAmount,
    proofUrl: o.proofUrl,
    proofUploadedAtIso: o.proofUploadedAt?.toISOString() ?? null,
    userNote: o.userNote,
    rejectReason: o.rejectReason,
    createdAtIso: o.createdAt.toISOString(),
    verifiedAtIso: o.verifiedAt?.toISOString() ?? null,
    expiresAtIso: o.expiresAt.toISOString(),
    userId: o.user.id,
    userName: o.user.name || "Peserta",
    userEmail: o.user.email,
    userWhatsapp: o.user.whatsapp,
    userInstitution: o.user.institution,
    planId: o.plan?.id ?? o.planId ?? "",
    planName: o.plan?.name ?? o.planName ?? "Paket Premium",
    planDurationDays: o.plan?.durationDays ?? o.planDurationDays ?? 30,
    paymentMethodName: o.paymentMethod?.name ?? null,
    paymentAccountName: o.paymentMethod?.accountName ?? null,
    paymentAccountNumber: o.paymentMethod?.accountNumber ?? null,
    paymentQrisImageUrl: o.paymentMethod?.qrisImageUrl ?? null,
    paymentInstructions: o.paymentMethod?.instructions ?? null,
    verifiedByName: o.verifiedBy?.name || o.verifiedBy?.email || null,
    subscriptionStartsAtIso: o.subscription?.startsAt.toISOString() ?? null,
    subscriptionEndsAtIso: o.subscription?.endsAt.toISOString() ?? null,
  }));

  const plans: AdminPlanItem[] = dbPlans.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description ?? "",
    requirementsText: p.requirementsText ?? "",
    price: p.price,
    durationDays: p.durationDays,
    coversAll: p.coversAll,
    tryoutIds: p.items
      .map((it) => it.tryoutId)
      .filter((id): id is string => Boolean(id)),
    tryoutTitles: p.items
      .map((it) => it.tryout?.title ?? "")
      .filter(Boolean),
    isPopular: p.isPopular,
    isActive: p.isActive,
    sortOrder: p.sortOrder,
    ordersCount: p._count.orders,
    subscriptionsCount: p._count.subscriptions,
  }));

  const tryoutOptions: PlanTryoutOptionItem[] = dbTryouts.map((t) => ({
    id: t.id,
    title: t.title,
    category: t.category ?? "SKD CAT",
    questionCount: t._count.questions,
    isPublished: t.isPublished,
  }));

  const methods: AdminPaymentMethodItem[] = dbMethods.map((m) => ({
    id: m.id,
    name: m.name,
    accountName: m.accountName ?? "",
    accountNumber: m.accountNumber ?? "",
    qrisImageUrl: m.qrisImageUrl,
    instructions: m.instructions ?? "",
    isActive: m.isActive,
    sortOrder: m.sortOrder,
    ordersCount: m._count.orders,
  }));

  const participants: ParticipantOptionItem[] = dbParticipants.map((u) => {
    const sub = u.subscriptions[0] ?? null;
    const waitingOrd = u.orders[0] ?? null;
    return {
      id: u.id,
      name: u.name ?? "",
      email: u.email,
      whatsapp: u.whatsapp,
      isPremium: Boolean(sub),
      activePlanName: sub?.plan?.name ?? sub?.planName ?? null,
      activeEndsAtIso: sub?.endsAt.toISOString() ?? null,
      activeIsLifetime: sub
        ? isLifetimeDate(sub.endsAt) ||
          isLifetimeDuration(sub.plan?.durationDays ?? sub.planDurationDays)
        : false,
      lastGrantedByName: sub?.grantedBy?.name || sub?.grantedBy?.email || null,
      lastGrantedAtIso: sub?.createdAt.toISOString() ?? null,
      waitingOrderInvoiceNo: waitingOrd?.invoiceNo ?? null,
    };
  });

  const paidOrders = orders.filter(
    (o) => o.status === "PAID" && o.totalAmount > 0,
  );
  const summary: BillingSummaryStats = {
    waitingVerificationCount: orders.filter(
      (o) => o.status === "WAITING_VERIFICATION",
    ).length,
    paidOrdersCount: paidOrders.length,
    totalRevenuePaid: paidOrders.reduce((acc, o) => acc + o.totalAmount, 0),
    activePlansCount: plans.filter((p) => p.isActive).length,
    activeMethodsCount: methods.filter((m) => m.isActive).length,
  };

  return {
    summary,
    orders,
    plans,
    methods,
    participants,
    tryoutOptions,
  };
}

export async function loadParticipantBillingData(user: {
  id: string;
  name: string | null;
  email: string;
  role: "ADMIN" | "PARTICIPANT";
  isPremium: boolean;
  gender: "MALE" | "FEMALE" | null;
  whatsapp: string | null;
  institution: string | null;
  domicile: string | null;
  profileCompletedAt: Date | null;
  activeSubscription: {
    startsAt: Date;
    endsAt: Date;
    plan: { name: string; durationDays: number };
  } | null;
  _count: { attempts: number };
}): Promise<{
  isPremium: boolean;
  activeSubscription: ParticipantActiveSubData | null;
  userSummary: DashboardUserSummary;
  plans: AdminPlanItem[];
  methods: AdminPaymentMethodItem[];
  myOrders: AdminOrderItem[];
  activeFreePlanIds: string[];
  activeFreeClaimPlans: AdminPlanItem[];
}> {
  const now = new Date();
  await syncExpiredBillingRecords(user.id, now);

  const [activePlans, activeMethods, userOrders, activeFreeSubs] =
    await Promise.all([
    prisma.plan.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: {
        items: {
          where: { tryoutId: { not: null } },
          select: {
            tryoutId: true,
            tryout: { select: { title: true, isPublished: true } },
          },
        },
      },
    }),
    prisma.paymentMethod.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),
    prisma.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        plan: { select: { id: true, name: true, durationDays: true } },
        paymentMethod: {
          select: {
            name: true,
            accountName: true,
            accountNumber: true,
            qrisImageUrl: true,
            instructions: true,
          },
        },
        verifiedBy: { select: { name: true, email: true } },
        subscription: { select: { startsAt: true, endsAt: true } },
      },
    }),
    prisma.subscription.findMany({
      where: {
        userId: user.id,
        status: "ACTIVE",
        endsAt: { gt: now },
        OR: [{ plan: { coversAll: false } }, { planCoversAll: false }],
      },
      orderBy: { endsAt: "desc" },
      select: {
        id: true,
        planId: true,
        planName: true,
        planDurationDays: true,
        unlockedTryoutIds: true,
        plan: {
          select: {
            id: true,
            name: true,
            description: true,
            requirementsText: true,
            durationDays: true,
            isActive: true,
            sortOrder: true,
            items: {
              where: { tryoutId: { not: null } },
              select: {
                tryoutId: true,
                tryout: { select: { title: true, isPublished: true } },
              },
            },
          },
        },
      },
    }),
  ]);

  const daysLeft = user.activeSubscription
    ? Math.max(
        0,
        Math.ceil(
          (user.activeSubscription.endsAt.getTime() - Date.now()) /
            (1000 * 60 * 60 * 24),
        ),
      )
    : null;

  const activeSubscription: ParticipantActiveSubData | null =
    user.activeSubscription
      ? {
          planName: user.activeSubscription.plan.name,
          durationDays: user.activeSubscription.plan.durationDays,
          startsAtIso: user.activeSubscription.startsAt.toISOString(),
          endsAtIso: user.activeSubscription.endsAt.toISOString(),
          daysLeft: daysLeft ?? 0,
        }
      : null;

  const userSummary: DashboardUserSummary = {
    id: user.id,
    name: user.name ?? "Peserta",
    email: user.email,
    role: user.role,
    isPremium: user.isPremium,
    isProfileComplete: Boolean(
      user.profileCompletedAt && user.whatsapp && user.domicile,
    ),
    gender: user.gender,
    whatsapp: user.whatsapp,
    institution: user.institution,
    domicile: user.domicile,
    planName: user.activeSubscription?.plan.name ?? null,
    planDurationDays: user.activeSubscription?.plan.durationDays ?? null,
    subscriptionStartsAt:
      user.activeSubscription?.startsAt.toISOString() ?? null,
    subscriptionEndsAt: user.activeSubscription?.endsAt.toISOString() ?? null,
    subscriptionDaysLeft: daysLeft,
    attemptCount: user._count.attempts,
    pendingOrdersCount: 0,
    unreadChatsCount: 0,
  };

  const plans: AdminPlanItem[] = activePlans.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description ?? "",
    requirementsText: p.requirementsText ?? "",
    price: p.price,
    durationDays: p.durationDays,
    coversAll: p.coversAll,
    tryoutIds: p.items
      .map((it) => it.tryoutId)
      .filter((id): id is string => Boolean(id)),
    tryoutTitles: p.items
      .filter((it) => it.tryout?.isPublished)
      .map((it) => it.tryout?.title ?? "")
      .filter(Boolean),
    isPopular: p.isPopular,
    isActive: p.isActive,
    sortOrder: p.sortOrder,
    ordersCount: 0,
    subscriptionsCount: 0,
  }));

  const methods: AdminPaymentMethodItem[] = activeMethods.map((m) => ({
    id: m.id,
    name: m.name,
    accountName: m.accountName ?? "",
    accountNumber: m.accountNumber ?? "",
    qrisImageUrl: m.qrisImageUrl,
    instructions: m.instructions ?? "",
    isActive: m.isActive,
    sortOrder: m.sortOrder,
    ordersCount: 0,
  }));

  const myOrders: AdminOrderItem[] = userOrders.map((o) => ({
    id: o.id,
    invoiceNo: o.invoiceNo,
    status: o.status,
    baseAmount: o.baseAmount,
    totalAmount: o.totalAmount,
    proofUrl: o.proofUrl,
    proofUploadedAtIso: o.proofUploadedAt?.toISOString() ?? null,
    userNote: o.userNote,
    rejectReason: o.rejectReason,
    createdAtIso: o.createdAt.toISOString(),
    verifiedAtIso: o.verifiedAt?.toISOString() ?? null,
    expiresAtIso: o.expiresAt.toISOString(),
    userId: user.id,
    userName: user.name || "Peserta",
    userEmail: user.email,
    userWhatsapp: user.whatsapp,
    userInstitution: user.institution,
    planId: o.plan?.id ?? o.planId ?? "",
    planName: o.plan?.name ?? o.planName ?? "Paket Premium",
    planDurationDays: o.plan?.durationDays ?? o.planDurationDays ?? 30,
    paymentMethodName: o.paymentMethod?.name ?? null,
    paymentAccountName: o.paymentMethod?.accountName ?? null,
    paymentAccountNumber: o.paymentMethod?.accountNumber ?? null,
    paymentQrisImageUrl: o.paymentMethod?.qrisImageUrl ?? null,
    paymentInstructions: o.paymentMethod?.instructions ?? null,
    verifiedByName: o.verifiedBy?.name || o.verifiedBy?.email || null,
    subscriptionStartsAtIso: o.subscription?.startsAt.toISOString() ?? null,
    subscriptionEndsAtIso: o.subscription?.endsAt.toISOString() ?? null,
  }));

  const activeFreePlanIds = Array.from(
    new Set(
      activeFreeSubs
        .map((s) => s.planId)
        .filter((id): id is string => Boolean(id)),
    ),
  );

  // Ambil judul tryout untuk langganan gratis yang kartu promonya sudah dihapus (planId = null) tetapi masa aktif peserta masih berjalan
  const orphanSnapshotTryoutIds = Array.from(
    new Set(
      activeFreeSubs
        .filter((s) => !s.plan)
        .flatMap((s) => s.unlockedTryoutIds ?? []),
    ),
  );
  const orphanPublishedTryouts =
    orphanSnapshotTryoutIds.length > 0
      ? await prisma.tryout.findMany({
          where: { id: { in: orphanSnapshotTryoutIds }, isPublished: true },
          select: { id: true, title: true },
        })
      : [];
  const orphanTryoutTitleMap = new Map(
    orphanPublishedTryouts.map((t) => [t.id, t.title]),
  );

  const seenFreeCardKey = new Set<string>();
  const activeFreeClaimPlans: AdminPlanItem[] = [];
  for (const s of activeFreeSubs) {
    const key = s.plan?.id ?? s.planId ?? s.id;
    if (seenFreeCardKey.has(key)) continue;
    seenFreeCardKey.add(key);

    const tryoutIds = s.plan
      ? s.plan.items
          .map((it) => it.tryoutId)
          .filter((id): id is string => Boolean(id))
      : (s.unlockedTryoutIds ?? []).filter((id) =>
          orphanTryoutTitleMap.has(id),
        );

    const tryoutTitles = s.plan
      ? s.plan.items
          .filter((it) => it.tryout?.isPublished)
          .map((it) => it.tryout?.title ?? "")
          .filter(Boolean)
      : tryoutIds
          .map((id) => orphanTryoutTitleMap.get(id) ?? "")
          .filter(Boolean);

    activeFreeClaimPlans.push({
      id: key,
      name: s.plan?.name ?? s.planName ?? "Akses Tryout Gratis",
      description: s.plan?.description ?? "",
      requirementsText: s.plan?.requirementsText ?? "",
      price: 0,
      durationDays: s.plan?.durationDays ?? s.planDurationDays ?? 7,
      coversAll: false,
      tryoutIds,
      tryoutTitles,
      isPopular: false,
      isActive: s.plan?.isActive ?? false,
      sortOrder: s.plan?.sortOrder ?? 0,
      ordersCount: 0,
      subscriptionsCount: 0,
    });
  }

  return {
    isPremium: user.isPremium,
    activeSubscription,
    userSummary,
    plans,
    methods,
    myOrders,
    activeFreePlanIds,
    activeFreeClaimPlans,
  };
}
