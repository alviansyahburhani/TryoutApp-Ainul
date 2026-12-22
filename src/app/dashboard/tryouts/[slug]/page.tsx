import { notFound } from "next/navigation";
import { requireAuthUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { loadLatestUserTryoutReviewResult } from "@/lib/tryout-review-data";
import {
  CatExamRoom,
  type ExamQuestionItem,
} from "@/components/tryouts/cat-exam-room";

export default async function TryoutDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const [{ slug }, { view }] = await Promise.all([params, searchParams]);
  const user = await requireAuthUser();
  const isAdmin = user.role === "ADMIN";

  const tryout = await prisma.tryout.findUnique({
    where: { slug },
    include: {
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
  const now = new Date();

  const [initialResult, activeOngoingAttempt] = await Promise.all([
    view === "pembahasan"
      ? loadLatestUserTryoutReviewResult({
          tryoutId: tryout.id,
          userId: user.id,
          isPremium: user.isPremium,
        })
      : Promise.resolve(null),
    !isAdmin && view !== "pembahasan"
      ? prisma.tryoutAttempt.findFirst({
          where: {
            userId: user.id,
            tryoutId: tryout.id,
            status: "ONGOING",
            deadlineAt: { gt: now },
          },
          orderBy: { startedAt: "desc" },
          select: {
            id: true,
            startedAt: true,
            deadlineAt: true,
            questionOrder: true,
          },
        })
      : Promise.resolve(null),
  ]);

  const reviewAllowedIds = initialResult?.reviewItems
    ? new Set(initialResult.reviewItems.map((r) => r.questionId))
    : null;

  const ongoingAllowedIds =
    activeOngoingAttempt && activeOngoingAttempt.questionOrder.length > 0
      ? new Set(activeOngoingAttempt.questionOrder)
      : null;

  // Proteksi Berlapis Anti-Inspect Element & Anti-Manipulasi Durasi Pengerjaan:
  // 1) Jika peserta BELUM klik "Mulai Kerjakan Sekarang" (tidak ada activeOngoingAttempt & bukan mode pembahasan sah),
  //    server SAMA SEKALI TIDAK mengirim isi pertanyaan, gambar, maupun teks opsi jawaban ke HTML/RSC payload.
  //    Isi soal baru dikirim dari server tepat pada detik startTryoutAttemptAction mencatat startedAt di database.
  // 2) Jika mode pembahasan sah (initialResult !== null), hanya kirim isi soal yang tercatat pada attempt tersebut.
  // 3) Soal > freeQuestionLimit tetap dikosongkan untuk peserta non-Pro.
  const questions: ExamQuestionItem[] = tryout.questions.map((q, idx) => {
    const sortOrder = idx + 1;
    const isLockedByTier = !user.isPremium && sortOrder > freeQuestionLimit;

    let canDeliverQuestionBody = false;
    if (isAdmin) {
      canDeliverQuestionBody = true;
    } else if (reviewAllowedIds) {
      canDeliverQuestionBody = !isLockedByTier && reviewAllowedIds.has(q.id);
    } else if (activeOngoingAttempt) {
      canDeliverQuestionBody =
        !isLockedByTier &&
        (ongoingAllowedIds ? ongoingAllowedIds.has(q.id) : true);
    }

    return {
      id: q.id,
      sortOrder,
      section: q.section ?? "TWK",
      type:
        q.type === "WEIGHTED_CHOICE" ? "WEIGHTED_CHOICE" : "SINGLE_CHOICE",
      content: canDeliverQuestionBody ? q.content : "",
      imageUrl: canDeliverQuestionBody ? q.imageUrl : null,
      options: canDeliverQuestionBody
        ? q.options.map((opt) => ({
            id: opt.id,
            label: opt.label,
            content: opt.content,
            imageUrl: opt.imageUrl,
          }))
        : [],
      isLocked: isLockedByTier,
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
        freeQuestionLimit,
        passingScore: tryout.passingScore ?? 311,
        isPublished: tryout.isPublished,
      }}
      questions={questions}
      userId={user.id}
      isAdmin={isAdmin}
      isPremium={user.isPremium}
      initialResult={initialResult}
      activeServerAttempt={
        activeOngoingAttempt
          ? {
              attemptId: activeOngoingAttempt.id,
              startedAtIso: activeOngoingAttempt.startedAt.toISOString(),
              deadlineAtIso: activeOngoingAttempt.deadlineAt.toISOString(),
            }
          : null
      }
    />
  );
}
