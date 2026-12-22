import { prisma } from "@/lib/prisma";

export type LeaderboardSectionMeta = {
  section: string;
  maxScore: number;
  questionCount: number;
  passingScore: number | null;
};

export type LeaderboardRowSectionScore = {
  section: string;
  score: number;
  maxScore: number;
  questionCount: number;
  correctCount: number;
  wrongCount: number;
  emptyCount: number;
  passingScore: number | null;
  isPassed: boolean | null;
};

export type LeaderboardWrongAnswerDetail = {
  questionId: string;
  questionNumber: number;
  section: string;
  questionContent: string;
  questionImageUrl: string | null;
  selectedLabel: string;
  selectedContent: string;
  correctLabel: string;
  correctContent: string;
  earnedScore: number;
  maxScore: number;
};

export type LeaderboardAttemptHistoryItem = {
  attemptId: string;
  attemptNumber: number;
  score: number;
  correctCount: number;
  wrongCount: number;
  emptyCount: number;
  durationSeconds: number;
  startedAtIso: string;
  finishedAtIso: string;
  isOfficialRanked: boolean;
};

export type LeaderboardParticipantRow = {
  rank: number;
  attemptId: string;
  attemptNumber: number;
  totalAttemptsCount: number;
  userId: string;
  userName: string;
  userEmail: string;
  userImage: string | null;
  userWhatsapp: string | null;
  institution: string | null;
  totalScore: number;
  maxPossibleScore: number;
  passingScore: number;
  isPassed: boolean;
  correctCount: number;
  wrongCount: number;
  emptyCount: number;
  durationSeconds: number;
  startedAtIso: string;
  finishedAtIso: string;
  sectionScores: LeaderboardRowSectionScore[];
  wrongAnswers: LeaderboardWrongAnswerDetail[];
  attemptHistory: LeaderboardAttemptHistoryItem[];
};

export type TryoutLeaderboardOption = {
  id: string;
  slug: string;
  title: string;
  category: string;
  isPublished: boolean;
  durationMinutes: number;
  questionCount: number;
  finishedParticipantsCount: number;
};

export type TryoutLeaderboardPayload = {
  tryout: {
    id: string;
    slug: string;
    title: string;
    category: string;
    isPublished: boolean;
    durationMinutes: number;
    questionCount: number;
    maxPossibleScore: number;
    passingScore: number;
  };
  sections: LeaderboardSectionMeta[];
  rows: LeaderboardParticipantRow[];
  stats: {
    totalParticipants: number;
    passedCount: number;
    failedCount: number;
    averageScore: number;
    highestScore: number;
  };
};

function parseRawSectionPassingGrades(
  raw: unknown,
): Record<string, number> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }
  const result: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const key = k.trim().toUpperCase();
    const num = Number(v);
    if (key && Number.isFinite(num) && num >= 0) {
      result[key] = Math.round(num);
    }
  }
  return Object.keys(result).length > 0 ? result : null;
}

function computeSafeDurationSeconds(
  startedAt: Date,
  finishedAt: Date | null,
  maxMinutes: number,
): number {
  const endMs = finishedAt ? finishedAt.getTime() : startedAt.getTime();
  const rawSeconds = Math.round((endMs - startedAt.getTime()) / 1000);
  const maxAllowedSeconds = Math.max(60, maxMinutes * 60 + 120);
  return Math.max(1, Math.min(rawSeconds, maxAllowedSeconds));
}

/**
 * Mengambil daftar semua paket tryout untuk selector pemantauan Admin.
 */
export async function loadAdminTryoutLeaderboardOptions(): Promise<
  TryoutLeaderboardOption[]
> {
  const tryouts = await prisma.tryout.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      slug: true,
      title: true,
      category: true,
      isPublished: true,
      durationMinutes: true,
      _count: {
        select: { questions: true },
      },
      attempts: {
        where: {
          status: "FINISHED",
          attemptNumber: 1,
          user: { isBanned: false },
        },
        select: {
          userId: true,
          attemptNumber: true,
          correctCount: true,
          wrongCount: true,
          emptyCount: true,
          _count: { select: { answers: true } },
        },
      },
    },
  });

  return tryouts.map((t) => {
    const uniqueUsers = new Set(
      t.attempts
        .filter(
          (a) =>
            a.attemptNumber === 1 &&
            (a._count.answers > 0 ||
              a.correctCount + a.wrongCount + a.emptyCount > 0),
        )
        .map((a) => a.userId),
    );
    return {
      id: t.id,
      slug: t.slug,
      title: t.title,
      category: t.category ?? "SKD CAT",
      isPublished: t.isPublished,
      durationMinutes: t.durationMinutes,
      questionCount: t._count.questions,
      finishedParticipantsCount: uniqueUsers.size,
    };
  });
}

/**
 * Menghitung papan peringkat lengkap untuk 1 paket tryout (beserta rincian skor tiap jenis soal / section).
 * Aturan Fair-Play CAT:
 * - Menggunakan percobaan pertama peserta yang memiliki jawaban (atau percobaan selesai paling awal jika kosong)
 *   sebagai skor resmi papan peringkat.
 * - Urutan Peringkat:
 *   1) Memenuhi seluruh Passing Grade (Lulus PG di atas Belum Lulus)
 *   2) Total Skor tertinggi
 *   3) Waktu pengerjaan tercepat (tie-breaker)
 *   4) Waktu submit lebih awal
 */
export async function loadTryoutLeaderboardData(
  tryoutId: string,
  options?: {
    includeAdmins?: boolean;
    includeWrongAnswerDetails?: boolean;
  },
): Promise<TryoutLeaderboardPayload | null> {
  const includeWrongDetails = Boolean(options?.includeWrongAnswerDetails);
  const includeAdminPii = options?.includeAdmins !== false;

  const tryout = await prisma.tryout.findUnique({
    where: { id: tryoutId },
    select: {
      id: true,
      slug: true,
      title: true,
      category: true,
      isPublished: true,
      durationMinutes: true,
      passingScore: true,
      sectionPassingGrades: true,
      questions: {
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          sortOrder: true,
          section: true,
          type: true,
          points: true,
          content: includeWrongDetails,
          imageUrl: includeWrongDetails,
          options: {
            orderBy: { sortOrder: "asc" },
            select: {
              id: true,
              label: true,
              content: includeWrongDetails,
              isCorrect: true,
              score: true,
            },
          },
        },
      },
    },
  });

  if (!tryout) return null;

  const rawSectionGrades = parseRawSectionPassingGrades(
    tryout.sectionPassingGrades,
  );

  // Petakan setiap questionId -> detail soal & hitung skor maksimal per jenis soal
  const questionMetaMap = new Map<
    string,
    {
      questionNumber: number;
      section: string;
      maxOptScore: number;
      isWeighted: boolean;
      content: string;
      imageUrl: string | null;
      options: Array<{
        id: string;
        label: string;
        content: string;
        isCorrect: boolean;
        score: number;
      }>;
    }
  >();
  const sectionOrder: string[] = [];
  const sectionMetaMap = new Map<
    string,
    { maxScore: number; questionCount: number }
  >();

  let maxPossibleScore = 0;

  tryout.questions.forEach((q, idx) => {
    const secKey = (q.section || "UMUM").trim().toUpperCase();
    const isWeighted = q.type === "WEIGHTED_CHOICE" || secKey.includes("TKP");
    const maxOptScore = isWeighted
      ? Math.max(5, ...q.options.map((o) => o.score))
      : Math.max(q.points || 5, ...q.options.map((o) => o.score));

    maxPossibleScore += maxOptScore;
    questionMetaMap.set(q.id, {
      questionNumber: idx + 1,
      section: secKey,
      maxOptScore,
      isWeighted,
      content: "content" in q && typeof q.content === "string" ? q.content : "",
      imageUrl:
        "imageUrl" in q && typeof q.imageUrl === "string" ? q.imageUrl : null,
      options: q.options.map((o) => ({
        id: o.id,
        label: o.label,
        content:
          "content" in o && typeof o.content === "string" ? o.content : "",
        isCorrect: o.isCorrect,
        score: o.score,
      })),
    });

    if (!sectionMetaMap.has(secKey)) {
      sectionOrder.push(secKey);
      sectionMetaMap.set(secKey, { maxScore: 0, questionCount: 0 });
    }
    const meta = sectionMetaMap.get(secKey)!;
    meta.maxScore += maxOptScore;
    meta.questionCount += 1;
  });

  // Jika ada konfigurasi sectionPassingGrades yang belum masuk sectionOrder
  if (rawSectionGrades) {
    for (const secKey of Object.keys(rawSectionGrades)) {
      if (!sectionMetaMap.has(secKey)) {
        sectionOrder.push(secKey);
        sectionMetaMap.set(secKey, { maxScore: 0, questionCount: 0 });
      }
    }
  }

  const sections: LeaderboardSectionMeta[] = sectionOrder.map((secKey) => {
    const meta = sectionMetaMap.get(secKey)!;
    return {
      section: secKey,
      maxScore: meta.maxScore,
      questionCount: meta.questionCount,
      passingScore: rawSectionGrades?.[secKey] ?? null,
    };
  });

  const sectionGradeEntries = rawSectionGrades
    ? Object.entries(rawSectionGrades)
    : [];

  const passingScore =
    sectionGradeEntries.length > 0
      ? sectionGradeEntries.reduce((sum, [, v]) => sum + v, 0)
      : (tryout.passingScore ?? Math.round(maxPossibleScore * 0.65));

  // Ambil attempt FINISHED pada paket tryout ini:
  // - Akun yang sedang dibekukan (isBanned: true) didiskualifikasi otomatis dari papan peringkat resmi.
  // - Pada mode Peserta (!includeAdminPii), database HANYA mengambil attemptNumber = 1 milik PARTICIPANT aktif
  //   dan SAMA SEKALI TIDAK men-SELECT kolom PII (email, whatsapp, institution) ke memori server.
  const finishedAttempts = await prisma.tryoutAttempt.findMany({
    where: {
      tryoutId: tryout.id,
      status: "FINISHED",
      ...(includeAdminPii ? {} : { attemptNumber: 1 }),
      user: includeAdminPii
        ? { isBanned: false }
        : { role: "PARTICIPANT", isBanned: false },
    },
    orderBy: [{ attemptNumber: "asc" }, { startedAt: "asc" }],
    select: {
      id: true,
      userId: true,
      attemptNumber: true,
      startedAt: true,
      finishedAt: true,
      score: true,
      correctCount: true,
      wrongCount: true,
      emptyCount: true,
      questionOrder: true,
      user: {
        select: {
          id: true,
          name: true,
          image: true,
          role: true,
          email: includeAdminPii,
          whatsapp: includeAdminPii,
          institution: includeAdminPii,
        },
      },
      answers: {
        select: {
          questionId: true,
          selectedOptionIds: true,
          isCorrect: true,
          score: true,
        },
      },
    },
  });

  // Kelompokkan attempt per userId
  const attemptsByUser = new Map<string, typeof finishedAttempts>();
  for (const att of finishedAttempts) {
    const list = attemptsByUser.get(att.userId) ?? [];
    list.push(att);
    attemptsByUser.set(att.userId, list);
  }

  const unrankedRows: Omit<LeaderboardParticipantRow, "rank">[] = [];

  for (const [, userAttempts] of attemptsByUser) {
    // Aturan Anti-Curang CAT Ketat:
    // 1) HANYA Percobaan #1 (attemptNumber === 1) yang berhak masuk ke Papan Peringkat Resmi.
    //    Jika peserta sengaja membuka soal di Percobaan #1 lalu menutup tab sampai waktu habis (tanpa submit)
    //    demi mengerjakan ulang di Percobaan #2 dengan durasi instan, Percobaan #2 TIDAK diizinkan masuk peringkat
    //    (kecuali di-reset resmi oleh Admin jika terjadi kendala teknis nyata).
    // 2) Percobaan #1 tersebut wajib benar-benar dikumpulkan (submit), termasuk jika dikumpulkan kosong seluruhnya.
    const officialAttempt = userAttempts.find(
      (a) =>
        a.attemptNumber === 1 &&
        (a.answers.length > 0 ||
          a.correctCount + a.wrongCount + a.emptyCount > 0),
    );

    if (!officialAttempt) continue;

    // Hitung skor, jumlah benar/kurang tepat/kosong per jenis soal, serta daftar soal kurang tepat
    const earnedBySection = new Map<string, number>();
    const countsBySection = new Map<
      string,
      { correct: number; wrong: number; empty: number }
    >();
    for (const sec of sections) {
      earnedBySection.set(sec.section, 0);
      countsBySection.set(sec.section, { correct: 0, wrong: 0, empty: 0 });
    }

    const answerByQuestionId = new Map(
      officialAttempt.answers.map((a) => [a.questionId, a]),
    );

    const activeQuestionIds =
      officialAttempt.questionOrder.length > 0
        ? officialAttempt.questionOrder
        : Array.from(questionMetaMap.keys());
    const activeQuestionSet = new Set(activeQuestionIds);

    const wrongAnswers: LeaderboardWrongAnswerDetail[] = [];

    for (const [qId, qMeta] of questionMetaMap) {
      if (!activeQuestionSet.has(qId)) continue;

      const secCounts = countsBySection.get(qMeta.section) ?? {
        correct: 0,
        wrong: 0,
        empty: 0,
      };
      countsBySection.set(qMeta.section, secCounts);

      const ans = answerByQuestionId.get(qId);
      const selectedOptId = ans?.selectedOptionIds?.[0] ?? null;

      if (!ans || !selectedOptId) {
        secCounts.empty += 1;
        continue;
      }

      const earned = Math.round(Number(ans.score ?? 0));
      earnedBySection.set(
        qMeta.section,
        (earnedBySection.get(qMeta.section) ?? 0) + earned,
      );

      const isQuestionCorrect =
        typeof ans.isCorrect === "boolean"
          ? ans.isCorrect
          : earned >= qMeta.maxOptScore;

      if (isQuestionCorrect) {
        secCounts.correct += 1;
      } else {
        secCounts.wrong += 1;

        if (includeWrongDetails) {
          const chosenOpt = qMeta.options.find((o) => o.id === selectedOptId);
          const bestOpt =
            qMeta.options.find((o) => o.isCorrect) ??
            [...qMeta.options].sort((a, b) => b.score - a.score)[0];

          wrongAnswers.push({
            questionId: qId,
            questionNumber: qMeta.questionNumber,
            section: qMeta.section,
            questionContent: qMeta.content,
            questionImageUrl: qMeta.imageUrl,
            selectedLabel: chosenOpt?.label ?? "?",
            selectedContent: chosenOpt?.content ?? "-",
            correctLabel: bestOpt?.label ?? "A",
            correctContent: bestOpt?.content ?? "-",
            earnedScore: earned,
            maxScore: qMeta.maxOptScore,
          });
        }
      }
    }

    wrongAnswers.sort((a, b) => a.questionNumber - b.questionNumber);

    const totalScore = Math.round(Number(officialAttempt.score ?? 0));

    const sectionScores: LeaderboardRowSectionScore[] = sections.map((sec) => {
      const earned = earnedBySection.get(sec.section) ?? 0;
      const c = countsBySection.get(sec.section) ?? {
        correct: 0,
        wrong: 0,
        empty: 0,
      };
      return {
        section: sec.section,
        score: earned,
        maxScore: sec.maxScore,
        questionCount: sec.questionCount,
        correctCount: c.correct,
        wrongCount: c.wrong,
        emptyCount: c.empty,
        passingScore: sec.passingScore,
        isPassed:
          sec.passingScore !== null ? earned >= sec.passingScore : null,
      };
    });

    const isPassed =
      sectionGradeEntries.length > 0
        ? sectionGradeEntries.every(
            ([secKey, minScore]) =>
              (earnedBySection.get(secKey.toUpperCase()) ?? 0) >= minScore,
          )
        : totalScore >= passingScore;

    const durationSeconds = computeSafeDurationSeconds(
      officialAttempt.startedAt,
      officialAttempt.finishedAt,
      tryout.durationMinutes,
    );

    const finishedDate =
      officialAttempt.finishedAt ?? officialAttempt.startedAt;

    const attemptHistory: LeaderboardAttemptHistoryItem[] = userAttempts.map(
      (a) => {
        const end = a.finishedAt ?? a.startedAt;
        return {
          attemptId: a.id,
          attemptNumber: a.attemptNumber,
          score: Math.round(Number(a.score ?? 0)),
          correctCount: a.correctCount,
          wrongCount: a.wrongCount,
          emptyCount: a.emptyCount,
          durationSeconds: computeSafeDurationSeconds(
            a.startedAt,
            a.finishedAt,
            tryout.durationMinutes,
          ),
          startedAtIso: a.startedAt.toISOString(),
          finishedAtIso: end.toISOString(),
          isOfficialRanked: a.id === officialAttempt.id,
        };
      },
    );

    const rawEmail =
      includeAdminPii &&
      "email" in officialAttempt.user &&
      typeof officialAttempt.user.email === "string"
        ? officialAttempt.user.email
        : "";
    const rawWhatsapp =
      includeAdminPii &&
      "whatsapp" in officialAttempt.user &&
      typeof officialAttempt.user.whatsapp === "string"
        ? officialAttempt.user.whatsapp
        : null;
    const rawInstitution =
      includeAdminPii &&
      "institution" in officialAttempt.user &&
      typeof officialAttempt.user.institution === "string"
        ? officialAttempt.user.institution.trim() || null
        : null;

    unrankedRows.push({
      attemptId: officialAttempt.id,
      attemptNumber: officialAttempt.attemptNumber,
      totalAttemptsCount: userAttempts.length,
      userId: officialAttempt.user.id,
      userName:
        officialAttempt.user.name?.trim() ||
        (includeAdminPii && rawEmail ? rawEmail.split("@")[0] : "") ||
        "Peserta",
      userEmail: rawEmail,
      userImage: officialAttempt.user.image ?? null,
      userWhatsapp: rawWhatsapp,
      institution: rawInstitution,
      totalScore,
      maxPossibleScore,
      passingScore,
      isPassed,
      correctCount: officialAttempt.correctCount,
      wrongCount: officialAttempt.wrongCount,
      emptyCount: officialAttempt.emptyCount,
      durationSeconds,
      startedAtIso: officialAttempt.startedAt.toISOString(),
      finishedAtIso: finishedDate.toISOString(),
      sectionScores,
      wrongAnswers,
      attemptHistory,
    });
  }

  // Urutkan peringkat resmi:
  // 1) Lulus PG di atas Belum Lulus
  // 2) Total skor tertinggi
  // 3) Durasi pengerjaan tercepat
  // 4) Waktu selesai lebih awal
  unrankedRows.sort((a, b) => {
    if (a.isPassed !== b.isPassed) {
      return a.isPassed ? -1 : 1;
    }
    if (b.totalScore !== a.totalScore) {
      return b.totalScore - a.totalScore;
    }
    if (a.durationSeconds !== b.durationSeconds) {
      return a.durationSeconds - b.durationSeconds;
    }
    return (
      new Date(a.finishedAtIso).getTime() - new Date(b.finishedAtIso).getTime()
    );
  });

  const rows: LeaderboardParticipantRow[] = unrankedRows.map((row, idx) => ({
    ...row,
    rank: idx + 1,
  }));

  const totalParticipants = rows.length;
  const passedCount = rows.filter((r) => r.isPassed).length;
  const failedCount = totalParticipants - passedCount;
  const highestScore =
    totalParticipants > 0
      ? Math.max(...rows.map((r) => r.totalScore))
      : 0;
  const averageScore =
    totalParticipants > 0
      ? Math.round(
          rows.reduce((sum, r) => sum + r.totalScore, 0) / totalParticipants,
        )
      : 0;

  return {
    tryout: {
      id: tryout.id,
      slug: tryout.slug,
      title: tryout.title,
      category: tryout.category ?? "SKD CAT",
      isPublished: tryout.isPublished,
      durationMinutes: tryout.durationMinutes,
      questionCount: tryout.questions.length,
      maxPossibleScore,
      passingScore,
    },
    sections,
    rows,
    stats: {
      totalParticipants,
      passedCount,
      failedCount,
      averageScore,
      highestScore,
    },
  };
}
