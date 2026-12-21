import { notFound } from "next/navigation";
import { requireAuthUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { hasFullTryoutAccess } from "@/lib/subscription-access";
import {
  CatExamRoom,
  type ExamQuestionItem,
} from "@/components/tryouts/cat-exam-room";
import type { FreeTryoutClaimInfo } from "@/components/tryouts/free-tryout-requirements-modal";

export default async function TryoutDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await requireAuthUser();
  const isAdmin = user.role === "ADMIN";

  const tryout = await prisma.tryout.findUnique({
    where: { slug },
    include: {
      planItems: {
        where: { plan: { isActive: true, coversAll: false } },
        select: {
          plan: {
            select: {
              id: true,
              name: true,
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
        take: 1,
      },
      questions: {
        orderBy: { sortOrder: "asc" },
        include: {
          options: {
            orderBy: { sortOrder: "asc" },
          },
        },
      },
    },
  });

  if (!tryout || (!tryout.isPublished && !isAdmin)) {
    notFound();
  }

  const freeQuestionLimit = tryout.freeQuestionLimit ?? 5;
  const fullAccess = hasFullTryoutAccess(user, tryout.id);
  const linkedFreePlan = tryout.planItems[0]?.plan ?? null;
  // Jika tryout ini masuk Program Gratis Bersyarat, peserta Free TIDAK BISA mengakses soal sama sekali sebelum di-Accept Admin
  const effectiveFreeLimit = linkedFreePlan ? 0 : freeQuestionLimit;

  let freeClaimOption: FreeTryoutClaimInfo | null = null;

  if (linkedFreePlan && (!fullAccess || isAdmin)) {
    const latestClaimOrder = !isAdmin
      ? await prisma.order.findFirst({
          where: {
            userId: user.id,
            planId: linkedFreePlan.id,
            status: { in: ["WAITING_VERIFICATION", "REJECTED"] },
          },
          orderBy: { createdAt: "desc" },
          select: { id: true, status: true, rejectReason: true },
        })
      : null;

    freeClaimOption = {
      planId: linkedFreePlan.id,
      planName: linkedFreePlan.name,
      durationDays: linkedFreePlan.durationDays,
      requirementsText: linkedFreePlan.requirementsText ?? "",
      tryoutTitles: linkedFreePlan.items
        .filter((it) => isAdmin || it.tryout?.isPublished)
        .map((it) => it.tryout?.title ?? "")
        .filter(Boolean),
      isWaitingVerification:
        latestClaimOrder?.status === "WAITING_VERIFICATION",
      lastRejectedReason:
        latestClaimOrder?.status === "REJECTED"
          ? latestClaimOrder.rejectReason
          : null,
    };
  }

  // Logika Pembatasan Berdasarkan Nomor Soal (100% Anti-Inspect Element):
  // - Pada Tryout Reguler (non-program gratis): soal 1..freeQuestionLimit terbuka, sisanya khusus Pro.
  // - Pada Tryout Program Gratis Bersyarat: SELURUH soal (1..N) TERKUNCI 100% di server sampai Admin menekan Accept (atau user Member Pro).
  const questions: ExamQuestionItem[] = tryout.questions.map((q, idx) => {
    const sortOrder = idx + 1;
    const isLocked = !fullAccess && sortOrder > effectiveFreeLimit;

    return {
      id: q.id,
      sortOrder,
      section: q.section ?? "TWK",
      type:
        q.type === "WEIGHTED_CHOICE" ? "WEIGHTED_CHOICE" : "SINGLE_CHOICE",
      content: isLocked ? "" : q.content,
      imageUrl: isLocked ? null : q.imageUrl,
      options: isLocked
        ? []
        : q.options.map((opt) => ({
            id: opt.id,
            label: opt.label,
            content: opt.content,
            imageUrl: opt.imageUrl,
          })),
      isLocked,
    };
  });

  return (
    <CatExamRoom
      tryoutData={{
        id: tryout.id,
        slug: tryout.slug,
        title: tryout.title,
        category: tryout.category ?? "SKD CAT",
        description: tryout.description ?? "",
        coverUrl: tryout.coverUrl ?? null,
        durationMinutes: tryout.durationMinutes,
        freeQuestionLimit: effectiveFreeLimit,
        passingScore: tryout.passingScore ?? 311,
        isPublished: tryout.isPublished,
      }}
      questions={questions}
      isAdmin={isAdmin}
      isPremium={user.isPremium}
      hasFullAccess={fullAccess}
      freeClaimOption={freeClaimOption}
    />
  );
}
