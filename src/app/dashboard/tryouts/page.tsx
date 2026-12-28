import { requireAuthUser } from "@/lib/auth-guard";
import { formatBriefDateId } from "@/lib/billing-domain";
import { prisma } from "@/lib/prisma";
import {
  TryoutsCatalog,
  type CatalogTryoutItem,
} from "@/components/tryouts/tryouts-catalog";

export default async function TryoutsListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const user = await requireAuthUser();
  const isAdmin = user.role === "ADMIN";

  const tryouts: CatalogTryoutItem[] = isAdmin
    ? await (async () => {
        const dbTryouts = await prisma.tryout.findMany({
          orderBy: { sortOrder: "asc" },
          include: {
            planItems: {
              where: { plan: { coversAll: false } },
              select: {
                plan: {
                  select: {
                    id: true,
                    name: true,
                    isActive: true,
                    durationDays: true,
                    requirementsText: true,
                    items: {
                      select: {
                        tryout: { select: { title: true, isPublished: true } },
                      },
                    },
                  },
                },
              },
            },
            questions: {
              orderBy: { sortOrder: "asc" },
              select: {
                id: true,
                sortOrder: true,
                section: true,
                content: true,
              },
            },
          },
        });
        return dbTryouts.map((t, idx) => {
          const activeFreePlan =
            t.planItems.find((it) => it.plan.isActive)?.plan ?? null;
          const anyFreePlan = activeFreePlan ?? t.planItems[0]?.plan ?? null;
          return {
            id: t.id,
            slug: t.slug,
            title: t.title,
            category: t.category ?? "SKD CAT",
            authorName: t.authorName?.trim() || "Tim Mentor Alumni",
            description:
              t.description ??
              "Simulasi CAT dengan sistem timer waktu nyata, bobot penilaian resmi, dan pembahasan lengkap.",
            coverUrl: t.coverUrl ?? null,
            durationMinutes: t.durationMinutes,
            freeQuestionLimit: anyFreePlan ? 0 : (t.freeQuestionLimit ?? 5),
            passingScore: t.passingScore ?? 311,
            questionCount: t.questions.length,
            questions: t.questions.map((qItem) => ({
              id: qItem.id,
              sortOrder: qItem.sortOrder,
              section: qItem.section ?? "TWK",
              content: qItem.content,
            })),
            isPublished: t.isPublished,
            themeIdx: idx % 3,
            freePlanId: activeFreePlan?.id ?? null,
            freePlanName: activeFreePlan?.name ?? null,
            freeAccessStatus: activeFreePlan ? "AVAILABLE" : null,
            freeAccessEndsAtLabel: null,
            freeClaimInfo: activeFreePlan
              ? {
                  planId: activeFreePlan.id,
                  planName: activeFreePlan.name,
                  durationDays: activeFreePlan.durationDays,
                  requirementsText: activeFreePlan.requirementsText ?? "",
                  tryoutTitles: activeFreePlan.items
                    .map((it) => it.tryout?.title ?? "")
                    .filter(Boolean),
                  isWaitingVerification: false,
                }
              : null,
          };
        });
      })()
    : await (async () => {
        const [dbTryouts, recentFreeOrders] = await Promise.all([
          prisma.tryout.findMany({
            where: { isPublished: true },
            orderBy: { sortOrder: "asc" },
            include: {
              planItems: {
                where: { plan: { coversAll: false } },
                select: {
                  plan: {
                    select: {
                      id: true,
                      name: true,
                      isActive: true,
                      durationDays: true,
                      requirementsText: true,
                      items: {
                        select: {
                          tryout: {
                            select: { title: true, isPublished: true },
                          },
                        },
                      },
                    },
                  },
                },
              },
              _count: { select: { questions: true } },
            },
          }),
          prisma.order.findMany({
            where: {
              userId: user.id,
              totalAmount: 0,
              status: { in: ["WAITING_VERIFICATION", "REJECTED"] },
              planId: { not: null },
            },
            orderBy: { createdAt: "desc" },
            select: { planId: true, status: true, rejectReason: true },
          }),
        ]);

        const latestOrderByPlanId = new Map<
          string,
          { status: string; rejectReason: string | null }
        >();
        for (const ord of recentFreeOrders) {
          if (ord.planId && !latestOrderByPlanId.has(ord.planId)) {
            latestOrderByPlanId.set(ord.planId, {
              status: ord.status,
              rejectReason: ord.rejectReason,
            });
          }
        }
        const waitingPlanIdSet = new Set(
          Array.from(latestOrderByPlanId.entries())
            .filter(([, val]) => val.status === "WAITING_VERIFICATION")
            .map(([planId]) => planId),
        );

        return dbTryouts.map((t, idx) => {
          const activeFreePlan =
            t.planItems.find((it) => it.plan.isActive)?.plan ?? null;
          const anyFreePlan = activeFreePlan ?? t.planItems[0]?.plan ?? null;
          const activeFreeInfo = user.unlockedTryoutAccess[t.id] ?? null;
          const isWaitingForAnyPlan = Boolean(
            anyFreePlan && waitingPlanIdSet.has(anyFreePlan.id),
          );
          const visibleFreePlan =
            activeFreePlan ?? (isWaitingForAnyPlan ? anyFreePlan : null);
          let freeAccessStatus: CatalogTryoutItem["freeAccessStatus"] = null;

          if (visibleFreePlan || activeFreeInfo) {
            if (user.isPremium) {
              freeAccessStatus = "PRO";
            } else if (activeFreeInfo) {
              freeAccessStatus = "ACTIVE";
            } else if (isWaitingForAnyPlan) {
              freeAccessStatus = "WAITING";
            } else if (activeFreePlan) {
              freeAccessStatus = "AVAILABLE";
            }
          }

          return {
            id: t.id,
            slug: t.slug,
            title: t.title,
            category: t.category ?? "SKD CAT",
            authorName: t.authorName?.trim() || "Tim Mentor Alumni",
            description:
              t.description ??
              "Simulasi CAT dengan sistem timer waktu nyata, bobot penilaian resmi, dan pembahasan lengkap.",
            coverUrl: t.coverUrl ?? null,
            durationMinutes: t.durationMinutes,
            freeQuestionLimit: anyFreePlan ? 0 : (t.freeQuestionLimit ?? 5),
            passingScore: t.passingScore ?? 311,
            questionCount: t._count.questions,
            // Jangan kirim isi teks soal Pro terkunci ke komponen client peserta
            questions: [],
            isPublished: t.isPublished,
            themeIdx: idx % 3,
            freePlanId: visibleFreePlan?.id ?? activeFreeInfo?.planId ?? null,
            freePlanName:
              visibleFreePlan?.name ?? activeFreeInfo?.planName ?? null,
            freeAccessStatus,
            freeAccessEndsAtLabel: activeFreeInfo
              ? formatBriefDateId(new Date(activeFreeInfo.endsAtIso))
              : null,
            freeClaimInfo:
              visibleFreePlan &&
              (freeAccessStatus === "AVAILABLE" ||
                freeAccessStatus === "WAITING")
                ? {
                    planId: visibleFreePlan.id,
                    planName: visibleFreePlan.name,
                    durationDays: visibleFreePlan.durationDays,
                    requirementsText: visibleFreePlan.requirementsText ?? "",
                    tryoutTitles: visibleFreePlan.items
                      .filter((it) => it.tryout?.isPublished)
                      .map((it) => it.tryout?.title ?? "")
                      .filter(Boolean),
                    isWaitingVerification: freeAccessStatus === "WAITING",
                    lastRejectedReason:
                      latestOrderByPlanId.get(visibleFreePlan.id)?.status ===
                      "REJECTED"
                        ? latestOrderByPlanId.get(visibleFreePlan.id)
                            ?.rejectReason ?? null
                        : null,
                  }
                : null,
          };
        });
      })();

  return (
    <TryoutsCatalog
      tryouts={tryouts}
      isAdmin={isAdmin}
      initialQuery={q}
    />
  );
}
