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
  const activeLinkedFreePlan =
    tryout.planItems.find((it) => it.plan.isActive)?.plan ?? null;
  const linkedFreePlan =
    activeLinkedFreePlan ?? tryout.planItems[0]?.plan ?? null;
  // Selama tryout terikat ke Paket Gratis Bersyarat (baik paketnya sedang aktif maupun dinonaktifkan/ditutup pendaftaran baru),
  // peserta yang belum di-Accept Admin TIDAK BISA mengakses 5 soal pertama sama sekali (anti-bocor).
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

    const canShowClaimOption =
      linkedFreePlan.isActive ||
      latestClaimOrder?.status === "WAITING_VERIFICATION";

    if (canShowClaimOption) {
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
