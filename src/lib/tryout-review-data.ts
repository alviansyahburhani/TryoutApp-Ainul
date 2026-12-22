import type {
  SubmittedSectionBreakdown,
  SubmitTryoutResult,
} from "@/app/actions/tryout-actions";
import { prisma } from "@/lib/prisma";

export type UserTryoutCompletionMeta = {
  hasFinishedAttempt: boolean;
  lastScore: number | null;
};

/**
 * Mengecek daftar paket tryout mana saja yang sudah pernah diselesaikan (dikumpulkan) oleh peserta,
 * beserta skor pengerjaan terakhirnya.
 * Mengabaikan sesi auto-expired kosong yang tidak pernah dikumpulkan.
 */
export async function loadUserCompletedTryoutMap(
  userId: string,
  tryoutIds: string[],
): Promise<Map<string, UserTryoutCompletionMeta>> {
  const resultMap = new Map<string, UserTryoutCompletionMeta>();
  if (!userId || tryoutIds.length === 0) return resultMap;

  const finishedAttempts = await prisma.tryoutAttempt.findMany({
    where: {
      userId,
      tryoutId: { in: tryoutIds },
      status: "FINISHED",
    },
    orderBy: [{ finishedAt: "desc" }, { attemptNumber: "desc" }],
    select: {
      tryoutId: true,
      score: true,
      correctCount: true,
      wrongCount: true,
      emptyCount: true,
      _count: {
        select: { answers: true },
      },
    },
  });

  for (const att of finishedAttempts) {
    if (resultMap.has(att.tryoutId)) continue;
    const isGenuinelySubmitted =
      att._count.answers > 0 ||
      att.correctCount + att.wrongCount + att.emptyCount > 0;
    if (!isGenuinelySubmitted) continue;

    resultMap.set(att.tryoutId, {
      hasFinishedAttempt: true,
      lastScore: Math.round(Number(att.score ?? 0)),
    });
  }

  return resultMap;
}

/**
 * Merekonstruksi hasil evaluasi & pembahasan lengkap (SubmitTryoutResult)
 * dari pengerjaan terakhir peserta yang sudah selesai pada suatu paket tryout.
 * - 100% Anti-Inspect Element: hanya menyertakan soal yang berhak diakses peserta (isPremium atau <= freeQuestionLimit).
 * - Mengembalikan null jika peserta belum pernah menyelesaikan/mengumpulkan tryout tersebut.
 */
export async function loadLatestUserTryoutReviewResult(params: {
  tryoutId: string;
  userId: string;
  isPremium: boolean;
}): Promise<SubmitTryoutResult | null> {
  const [tryout, attempts] = await Promise.all([
    prisma.tryout.findUnique({
      where: { id: params.tryoutId },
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
    }),
    prisma.tryoutAttempt.findMany({
      where: {
        userId: params.userId,
        tryoutId: params.tryoutId,
        status: "FINISHED",
      },
      orderBy: [{ finishedAt: "desc" }, { attemptNumber: "desc" }],
      include: {
        answers: true,
      },
    }),
  ]);

  if (!tryout) return null;

  const latestSubmitted = attempts.find(
    (a) =>
      a.answers.length > 0 ||
      a.correctCount + a.wrongCount + a.emptyCount > 0,
  );

  if (!latestSubmitted) return null;

  const freeLimit = tryout.freeQuestionLimit ?? tryout.questions.length;
  const attemptQuestionSet =
    latestSubmitted.questionOrder.length > 0
      ? new Set(latestSubmitted.questionOrder)
      : null;

  // Batasi ketat pembahasan HANYA pada soal yang benar-benar termasuk dalam sesi attempt tersebut
  // DAN masih berhak diakses oleh status langganan peserta saat ini (anti-bocor soal Pro 6..N saat baru upgrade).
  const accessibleQuestions = tryout.questions.filter((q, idx) => {
    const allowedNow = params.isPremium || idx + 1 <= freeLimit;
    const wasInAttempt = attemptQuestionSet
      ? attemptQuestionSet.has(q.id)
      : idx + 1 <= freeLimit;
    return allowedNow && wasInAttempt;
  });

  const answerByQuestionId = new Map(
    latestSubmitted.answers.map((a) => [a.questionId, a]),
  );

  let totalScore = 0;
  let maxPossibleScore = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let emptyCount = 0;

  const sectionMap = new Map<string, SubmittedSectionBreakdown>();
  const reviewItems: NonNullable<SubmitTryoutResult["reviewItems"]> = [];

  for (let idx = 0; idx < accessibleQuestions.length; idx++) {
    const q = accessibleQuestions[idx];
    const sortOrder = idx + 1;
    const secKey = (q.section || "UMUM").toUpperCase();
    const isWeighted = q.type === "WEIGHTED_CHOICE" || secKey.includes("TKP");

    const maxOptScore = isWeighted
      ? Math.max(5, ...q.options.map((o) => o.score))
      : Math.max(q.points || 5, ...q.options.map((o) => o.score));

    maxPossibleScore += maxOptScore;

    const savedAns = answerByQuestionId.get(q.id);
    const selectedOptionId = savedAns?.selectedOptionIds?.[0] ?? null;
    const chosenOpt = selectedOptionId
      ? q.options.find((o) => o.id === selectedOptionId)
      : undefined;

    const bestOpt =
      q.options.find((o) => o.isCorrect) ??
      [...q.options].sort((a, b) => b.score - a.score)[0];

    let earnedScore = 0;
    let isCorrect = false;

    if (!chosenOpt) {
      emptyCount += 1;
    } else if (isWeighted) {
      earnedScore = chosenOpt.score;
      isCorrect = chosenOpt.score >= maxOptScore;
      if (isCorrect) {
        correctCount += 1;
      } else {
        wrongCount += 1;
      }
    } else {
      isCorrect = chosenOpt.isCorrect;
      earnedScore = isCorrect ? chosenOpt.score || q.points || 5 : 0;
      if (isCorrect) {
        correctCount += 1;
      } else {
        wrongCount += 1;
      }
    }

    totalScore += earnedScore;

    const existingSec = sectionMap.get(secKey) ?? {
      section: secKey,
      score: 0,
      maxScore: 0,
      questionCount: 0,
      correctCount: 0,
    };
    existingSec.score += earnedScore;
    existingSec.maxScore += maxOptScore;
    existingSec.questionCount += 1;
    if (isCorrect) existingSec.correctCount += 1;
    sectionMap.set(secKey, existingSec);

    reviewItems.push({
      questionId: q.id,
      sortOrder,
      section: secKey,
      selectedOptionId: chosenOpt?.id ?? null,
      selectedLabel: chosenOpt?.label ?? null,
      correctLabel: bestOpt?.label ?? "A",
      earnedScore,
      maxQuestionScore: maxOptScore,
      isCorrect,
      explanation: tryout.showExplanation ? (q.explanation ?? null) : null,
      optionScores: q.options.map((o) => ({
        id: o.id,
        label: o.label,
        score: isWeighted
          ? o.score
          : o.isCorrect
            ? o.score || q.points || 5
            : 0,
        isCorrect: o.isCorrect || (isWeighted && o.score >= maxOptScore),
      })),
    });
  }

  const rawSectionGrades =
    tryout.sectionPassingGrades &&
    typeof tryout.sectionPassingGrades === "object" &&
    !Array.isArray(tryout.sectionPassingGrades)
      ? (tryout.sectionPassingGrades as Record<string, number>)
      : null;

  const sectionEntries = rawSectionGrades
    ? Object.entries(rawSectionGrades).filter(
        ([k, v]) =>
          k.trim().length > 0 && typeof v === "number" && Number.isFinite(v),
      )
    : [];

  const sectionBreakdowns: SubmittedSectionBreakdown[] = Array.from(
    sectionMap.values(),
  ).map((sb) => {
    const secKey = sb.section.toUpperCase();
    const secPassing = rawSectionGrades?.[secKey] ?? null;
    return {
      ...sb,
      passingScore: secPassing,
      isPassed: secPassing !== null ? sb.score >= secPassing : null,
    };
  });

  const passingScore =
    sectionEntries.length > 0
      ? sectionEntries.reduce((sum, [, v]) => sum + v, 0)
      : (tryout.passingScore ?? Math.round(maxPossibleScore * 0.65));

  const isPassed =
    sectionEntries.length > 0
      ? sectionEntries.every(
          ([secKey, minScore]) =>
            (sectionMap.get(secKey.toUpperCase())?.score ?? 0) >= minScore,
        )
      : totalScore >= passingScore;

  return {
    ok: true,
    attemptId: latestSubmitted.id,
    totalScore,
    maxPossibleScore,
    passingScore,
    isPassed,
    correctCount,
    wrongCount,
    emptyCount,
    sectionBreakdowns,
    reviewItems,
  };
}
