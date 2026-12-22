"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminUser, requireAuthUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import {
  deleteFileFromStorage,
  deleteFilesFromStorage,
} from "@/lib/storage";

export type TryoutActionState = {
  error?: string;
  success?: string;
  fieldErrors?: {
    title?: string;
    category?: string;
    authorName?: string;
    description?: string;
    durationMinutes?: string;
    freeQuestionLimit?: string;
    passingScore?: string;
    questions?: string;
  };
};

export type QuestionOptionDraft = {
  label: "A" | "B" | "C" | "D" | "E";
  content: string;
  imageUrl?: string;
  isCorrect: boolean;
  score: number;
};

export type QuestionDraftInput = {
  id?: string;
  section: string; // "TWK" | "TIU" | "TKP"
  type: "SINGLE_CHOICE" | "WEIGHTED_CHOICE";
  content: string;
  imageUrl?: string;
  explanation?: string;
  points: number;
  options: QuestionOptionDraft[];
};

// =====================================================================
//  SHARED HELPERS & AUTO-ENSURE DB COLUMNS
// =====================================================================

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
}

const tryoutFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Judul paket tryout minimal 3 karakter")
    .max(120, "Judul paket tryout maksimal 120 karakter"),
  category: z
    .string()
    .trim()
    .min(2, "Kategori wajib diisi (contoh: SKD CAT, TWK, TIU, TKP)")
    .max(40, "Kategori maksimal 40 karakter"),
  authorName: z
    .string()
    .trim()
    .min(2, "Nama pembuat tryout minimal 2 karakter")
    .max(60, "Nama pembuat tryout maksimal 60 karakter"),
  description: z
    .string()
    .trim()
    .min(10, "Deskripsi singkat minimal 10 karakter")
    .max(400, "Deskripsi singkat maksimal 400 karakter"),
  coverUrl: z.string().trim().optional().or(z.literal("")),
  durationMinutes: z.coerce
    .number()
    .int()
    .min(5, "Durasi minimal 5 menit")
    .max(300, "Durasi maksimal 300 menit"),
  freeQuestionLimit: z.coerce
    .number()
    .int()
    .min(0, "Minimal 0 soal gratis")
    .max(500, "Maksimal 500 soal gratis"),
  passingScore: z.coerce
    .number()
    .int()
    .min(0, "Passing grade minimal 0")
    .max(1000, "Passing grade maksimal 1000"),
  isPublished: z.boolean(),
});

const DEFAULT_AUTHOR_NAME = "Tim Mentor Alumni";

function extractFieldErrors<T extends Record<string, string | undefined>>(
  issues: z.ZodIssue[],
): T {
  const fieldErrors = {} as T;
  for (const issue of issues) {
    const key = issue.path[0] as keyof T | undefined;
    if (key && !fieldErrors[key]) {
      fieldErrors[key] = issue.message as T[keyof T];
    }
  }
  return fieldErrors;
}

function parseSectionPassingGradesJson(
  rawValue: FormDataEntryValue | null,
): Record<string, number> | null {
  if (typeof rawValue !== "string" || !rawValue.trim().startsWith("{")) {
    return null;
  }
  try {
    const parsed = JSON.parse(rawValue) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    const result: Record<string, number> = {};
    for (const [rawKey, rawVal] of Object.entries(parsed)) {
      const key = String(rawKey).trim().toUpperCase();
      const num = Math.max(0, Math.round(Number(rawVal)));
      if (key && Number.isFinite(num)) {
        result[key] = num;
      }
    }
    return Object.keys(result).length > 0 ? result : null;
  } catch {
    return null;
  }
}

function parseQuestionsJson(
  rawValue: FormDataEntryValue | null,
): QuestionDraftInput[] {
  if (typeof rawValue !== "string" || !rawValue.trim().startsWith("[")) {
    return [];
  }
  try {
    const parsed = JSON.parse(rawValue) as QuestionDraftInput[];
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map((q) => {
        const section = String(q.section || "TWK")
          .trim()
          .toUpperCase();
        const isWeighted =
          q.type === "WEIGHTED_CHOICE" || section.includes("TKP");
        const points = Math.max(1, Number(q.points ?? 5));
        const rawOptions = Array.isArray(q.options) ? q.options : [];

        const normalizedOptions: QuestionOptionDraft[] = (
          ["A", "B", "C", "D", "E"] as const
        ).map((label, idx) => {
          const found = rawOptions[idx];
          const isCorrect = Boolean(found?.isCorrect);
          const score = isWeighted
            ? Math.max(0, Math.min(10, Number(found?.score ?? (idx === 0 ? 5 : 1))))
            : isCorrect
              ? points
              : 0;

          return {
            label,
            content: String(found?.content ?? "").trim(),
            imageUrl: String(found?.imageUrl ?? "").trim() || undefined,
            isCorrect: isWeighted ? score === 5 : isCorrect,
            score,
          };
        });

        return {
          section,
          type: isWeighted
            ? ("WEIGHTED_CHOICE" as const)
            : ("SINGLE_CHOICE" as const),
          content: String(q.content ?? "").trim(),
          imageUrl: String(q.imageUrl ?? "").trim() || undefined,
          explanation: String(q.explanation ?? "").trim() || undefined,
          points,
          options: normalizedOptions,
        };
      })
      .filter(
        (q) =>
          (q.content.length >= 2 || Boolean(q.imageUrl)) &&
          q.options.some((o) => o.content.length >= 1 || Boolean(o.imageUrl)),
      );
  } catch {
    return [];
  }
}

function revalidateTryoutPaths(slug?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/tryouts");
  if (slug) {
    revalidatePath(`/dashboard/tryouts/${slug}`);
  }
}

// =====================================================================
//  1. BUAT PAKET TRYOUT BARU BESERTA DAFTAR SOAL (ADMIN)
// =====================================================================
export async function createTryoutAction(
  _prev: TryoutActionState,
  formData: FormData,
): Promise<TryoutActionState> {
  const admin = await requireAdminUser();

  const parsed = tryoutFormSchema.safeParse({
    title: formData.get("title"),
    category: formData.get("category"),
    authorName: formData.get("authorName") || DEFAULT_AUTHOR_NAME,
    description: formData.get("description"),
    coverUrl: formData.get("coverUrl") ?? "",
    durationMinutes: formData.get("durationMinutes") ?? 100,
    freeQuestionLimit: formData.get("freeQuestionLimit") ?? 5,
    passingScore: formData.get("passingScore") ?? 311,
    isPublished: formData.get("isPublished") === "on",
  });

  if (!parsed.success) {
    return {
      fieldErrors: extractFieldErrors<
        NonNullable<TryoutActionState["fieldErrors"]>
      >(parsed.error.issues),
    };
  }

  const baseSlug = slugify(parsed.data.title) || "tryout";
  const uniqueSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
  const count = await prisma.tryout.count();
  const importedQuestions = parseQuestionsJson(formData.get("questionsJson"));
  const sectionPassingGrades = parseSectionPassingGradesJson(
    formData.get("sectionPassingGradesJson"),
  );
  const computedPassingScore = sectionPassingGrades
    ? Object.values(sectionPassingGrades).reduce((sum, v) => sum + v, 0)
    : parsed.data.passingScore;

  if (importedQuestions.length === 0) {
    return {
      fieldErrors: {
        questions:
          "Minimal 1 soal wajib diisi lengkap (pertanyaan dan pilihan jawaban A–E).",
      },
    };
  }

  const created = await prisma.tryout.create({
    data: {
      slug: uniqueSlug,
      title: parsed.data.title,
      category: parsed.data.category.toUpperCase(),
      authorName: parsed.data.authorName,
      coverUrl: parsed.data.coverUrl || null,
      description: parsed.data.description,
      durationMinutes: parsed.data.durationMinutes,
      freeQuestionLimit: parsed.data.freeQuestionLimit,
      passingScore: computedPassingScore,
      ...(sectionPassingGrades ? { sectionPassingGrades } : {}),
      isPublished: parsed.data.isPublished,
      sortOrder: count,
      ...(importedQuestions.length > 0
        ? {
            questions: {
              create: importedQuestions.map((q, qIdx) => ({
                section: q.section,
                type: q.type,
                content: q.content || "(Perhatikan gambar soal di bawah ini)",
                imageUrl: q.imageUrl || null,
                explanation: q.explanation || null,
                points: q.points,
                sortOrder: qIdx + 1,
                options: {
                  create: q.options.map((opt, optIdx) => ({
                    label: opt.label,
                    content: opt.content || `Pilihan ${opt.label}`,
                    imageUrl: opt.imageUrl || null,
                    isCorrect: opt.isCorrect,
                    score: opt.score,
                    sortOrder: optIdx + 1,
                  })),
                },
              })),
            },
          }
        : {}),
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "TRYOUT_CREATED",
      targetType: "Tryout",
      targetId: created.id,
      meta: {
        title: created.title,
        durationMinutes: created.durationMinutes,
        freeQuestionLimit: created.freeQuestionLimit,
        questionCount: importedQuestions.length,
      },
    },
  });

  revalidateTryoutPaths(created.slug);

  return {
    success:
      importedQuestions.length > 0
        ? `Paket Tryout beserta ${importedQuestions.length} soal CAT berhasil dibuat!`
        : "Paket Tryout berhasil dibuat!",
  };
}

// =====================================================================
//  2. UPDATE PAKET TRYOUT & TAMBAH SOAL BARU DARI MODAL EDIT (ADMIN)
// =====================================================================
export async function updateTryoutFullAction(
  _prev: TryoutActionState,
  formData: FormData,
): Promise<TryoutActionState> {
  const admin = await requireAdminUser();

  const tryoutId = String(formData.get("tryoutId") ?? "");
  if (!tryoutId) {
    return { error: "ID Paket Tryout tidak ditemukan." };
  }

  const parsed = tryoutFormSchema.safeParse({
    title: formData.get("title"),
    category: formData.get("category"),
    authorName: formData.get("authorName") || DEFAULT_AUTHOR_NAME,
    description: formData.get("description"),
    coverUrl: formData.get("coverUrl") ?? "",
    durationMinutes: formData.get("durationMinutes") ?? 100,
    freeQuestionLimit: formData.get("freeQuestionLimit") ?? 5,
    passingScore: formData.get("passingScore") ?? 311,
    isPublished: formData.get("isPublished") === "on",
  });

  if (!parsed.success) {
    return {
      fieldErrors: extractFieldErrors<
        NonNullable<TryoutActionState["fieldErrors"]>
      >(parsed.error.issues),
    };
  }

  const newQuestions = parseQuestionsJson(formData.get("questionsJson"));
  const [existingTryout, existingQuestionCount] = await Promise.all([
    prisma.tryout.findUnique({
      where: { id: tryoutId },
      select: { coverUrl: true },
    }),
    prisma.question.count({
      where: { tryoutId },
    }),
  ]);
  const previousCoverUrl = existingTryout?.coverUrl ?? null;
  const coverUrlValue = parsed.data.coverUrl || null;
  const sectionPassingGrades = parseSectionPassingGradesJson(
    formData.get("sectionPassingGradesJson"),
  );
  const computedPassingScore = sectionPassingGrades
    ? Object.values(sectionPassingGrades).reduce((sum, v) => sum + v, 0)
    : parsed.data.passingScore;

  const updated = await prisma.tryout.update({
    where: { id: tryoutId },
    data: {
      title: parsed.data.title,
      category: parsed.data.category.toUpperCase(),
      authorName: parsed.data.authorName,
      coverUrl: coverUrlValue,
      description: parsed.data.description,
      durationMinutes: parsed.data.durationMinutes,
      freeQuestionLimit: parsed.data.freeQuestionLimit,
      passingScore: computedPassingScore,
      ...(sectionPassingGrades ? { sectionPassingGrades } : {}),
      isPublished: parsed.data.isPublished,
      ...(newQuestions.length > 0
        ? {
            questions: {
              create: newQuestions.map((q, qIdx) => ({
                section: q.section,
                type: q.type,
                content: q.content || "(Perhatikan gambar soal di bawah ini)",
                imageUrl: q.imageUrl || null,
                explanation: q.explanation || null,
                points: q.points,
                sortOrder: existingQuestionCount + qIdx + 1,
                options: {
                  create: q.options.map((opt, optIdx) => ({
                    label: opt.label,
                    content: opt.content || `Pilihan ${opt.label}`,
                    imageUrl: opt.imageUrl || null,
                    isCorrect: opt.isCorrect,
                    score: opt.score,
                    sortOrder: optIdx + 1,
                  })),
                },
              })),
            },
          }
        : {}),
    },
  });

  if (previousCoverUrl && previousCoverUrl !== coverUrlValue) {
    await deleteFileFromStorage(previousCoverUrl);
  }

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "TRYOUT_UPDATED",
      targetType: "Tryout",
      targetId: updated.id,
      meta: {
        title: updated.title,
        durationMinutes: updated.durationMinutes,
        freeQuestionLimit: updated.freeQuestionLimit,
        addedQuestions: newQuestions.length,
      },
    },
  });

  revalidateTryoutPaths(updated.slug);

  return {
    success:
      newQuestions.length > 0
        ? `Perubahan tryout & ${newQuestions.length} soal baru berhasil disimpan!`
        : "Perubahan paket tryout berhasil disimpan!",
  };
}

// =====================================================================
//  2B. UPDATE PENGATURAN CEPAT TRYOUT DARI HEADER RUANG UJIAN (ADMIN)
// =====================================================================
export async function updateTryoutSettingsAction(formData: FormData) {
  const admin = await requireAdminUser();

  const tryoutId = String(formData.get("tryoutId") ?? "");
  if (!tryoutId) return;

  const durationMinutes = Math.max(
    5,
    Number(formData.get("durationMinutes") ?? 100),
  );
  const freeQuestionLimit = Math.max(
    0,
    Number(formData.get("freeQuestionLimit") ?? 5),
  );
  const isPublished = formData.get("isPublished") === "on";

  const updated = await prisma.tryout.update({
    where: { id: tryoutId },
    data: {
      durationMinutes,
      freeQuestionLimit,
      isPublished,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "TRYOUT_SETTINGS_UPDATED",
      targetType: "Tryout",
      targetId: updated.id,
      meta: { durationMinutes, freeQuestionLimit, isPublished },
    },
  });

  revalidateTryoutPaths(updated.slug);
}

// =====================================================================
//  3. TOGGLE PUBLISH / DRAFT & HAPUS PAKET TRYOUT (ADMIN)
// =====================================================================
export async function toggleTryoutPublishAction(
  tryoutId: string,
  nextPublished: boolean,
) {
  const admin = await requireAdminUser();
  const updated = await prisma.tryout.update({
    where: { id: tryoutId },
    data: { isPublished: nextPublished },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "TRYOUT_PUBLISH_TOGGLED",
      targetType: "Tryout",
      targetId: updated.id,
      meta: { isPublished: nextPublished },
    },
  });

  revalidateTryoutPaths(updated.slug);
}

export async function deleteTryoutAction(tryoutId: string) {
  const admin = await requireAdminUser();

  const existing = await prisma.tryout.findUnique({
    where: { id: tryoutId },
    select: {
      coverUrl: true,
      questions: {
        select: {
          imageUrl: true,
          options: { select: { imageUrl: true } },
        },
      },
    },
  });

  await prisma.tryout.delete({ where: { id: tryoutId } });

  if (existing) {
    await deleteFilesFromStorage([
      existing.coverUrl,
      ...existing.questions.flatMap((q) => [
        q.imageUrl,
        ...q.options.map((o) => o.imageUrl),
      ]),
    ]);
  }

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "TRYOUT_DELETED",
      targetType: "Tryout",
      targetId: tryoutId,
    },
  });

  revalidateTryoutPaths();
}

// =====================================================================
//  4. HAPUS SOAL & URUTKAN ULANG NOMOR SOAL (ADMIN)
// =====================================================================
export async function deleteQuestionAction(
  questionId: string,
  tryoutId: string,
  tryoutSlug: string,
) {
  await requireAdminUser();

  const existingQuestion = await prisma.question.findUnique({
    where: { id: questionId },
    select: {
      imageUrl: true,
      options: { select: { imageUrl: true } },
    },
  });

  await prisma.question.delete({
    where: { id: questionId },
  });

  if (existingQuestion) {
    await deleteFilesFromStorage([
      existingQuestion.imageUrl,
      ...existingQuestion.options.map((o) => o.imageUrl),
    ]);
  }

  const remaining = await prisma.question.findMany({
    where: { tryoutId },
    orderBy: { sortOrder: "asc" },
    select: { id: true },
  });

  await Promise.all(
    remaining.map((q, idx) =>
      prisma.question.update({
        where: { id: q.id },
        data: { sortOrder: idx + 1 },
      }),
    ),
  );

  revalidateTryoutPaths(tryoutSlug);
}

// =====================================================================
//  5. TAMBAH BANYAK SOAL SEKALIGUS DARI RUANG TRYOUT (ADMIN)
// =====================================================================
export async function addQuestionsToTryoutAction(params: {
  tryoutId: string;
  tryoutSlug: string;
  questions: QuestionDraftInput[];
}): Promise<{ ok: boolean; addedCount?: number; error?: string }> {
  const admin = await requireAdminUser();

  const fakeForm = new FormData();
  fakeForm.set("questionsJson", JSON.stringify(params.questions));
  const validQuestions = parseQuestionsJson(fakeForm.get("questionsJson"));

  if (validQuestions.length === 0) {
    return {
      ok: false,
      error: "Pastikan pertanyaan dan minimal 1 pilihan jawaban sudah diisi.",
    };
  }

  const existingCount = await prisma.question.count({
    where: { tryoutId: params.tryoutId },
  });

  for (let i = 0; i < validQuestions.length; i++) {
    const q = validQuestions[i];
    await prisma.question.create({
      data: {
        tryoutId: params.tryoutId,
        section: q.section,
        type: q.type,
        content: q.content || "(Perhatikan gambar soal di bawah ini)",
        imageUrl: q.imageUrl || null,
        explanation: q.explanation || null,
        points: q.points,
        sortOrder: existingCount + i + 1,
        options: {
          create: q.options.map((opt, optIdx) => ({
            label: opt.label,
            content: opt.content || `Pilihan ${opt.label}`,
            imageUrl: opt.imageUrl || null,
            isCorrect: opt.isCorrect,
            score: opt.score,
            sortOrder: optIdx + 1,
          })),
        },
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "TRYOUT_QUESTIONS_ADDED",
      targetType: "Tryout",
      targetId: params.tryoutId,
      meta: { addedCount: validQuestions.length },
    },
  });

  revalidateTryoutPaths(params.tryoutSlug);
  return { ok: true, addedCount: validQuestions.length };
}

// =====================================================================
//  6. SUBMIT PENGERJAAN SIMULASI TRYOUT CAT & HITUNG SKOR DI SERVER
// =====================================================================
export type SubmittedSectionBreakdown = {
  section: string;
  score: number;
  maxScore: number;
  questionCount: number;
  correctCount: number;
  passingScore?: number | null;
  isPassed?: boolean | null;
};

export type SubmitTryoutResult = {
  ok: boolean;
  error?: string;
  expired?: boolean;
  attemptId?: string;
  totalScore?: number;
  maxPossibleScore?: number;
  passingScore?: number;
  isPassed?: boolean;
  correctCount?: number;
  wrongCount?: number;
  emptyCount?: number;
  sectionBreakdowns?: SubmittedSectionBreakdown[];
  reviewItems?: Array<{
    questionId: string;
    sortOrder: number;
    section: string;
    selectedOptionId: string | null;
    selectedLabel: string | null;
    correctLabel: string;
    earnedScore: number;
    maxQuestionScore: number;
    isCorrect: boolean;
    explanation: string | null;
    optionScores: Array<{ id: string; label: string; score: number; isCorrect: boolean }>;
  }>;
};

export type StartedExamQuestionPayload = {
  id: string;
  sortOrder: number;
  section: string;
  type: "SINGLE_CHOICE" | "WEIGHTED_CHOICE";
  content: string;
  imageUrl: string | null;
  options: Array<{
    id: string;
    label: string;
    content: string;
    imageUrl: string | null;
  }>;
  isLocked: boolean;
};

const safeIdSchema = z.string().trim().min(1).max(64);

export async function startTryoutAttemptAction(params: {
  tryoutId: string;
}): Promise<{
  ok: boolean;
  attemptId?: string;
  startedAtIso?: string;
  deadlineAtIso?: string;
  questions?: StartedExamQuestionPayload[];
  error?: string;
}> {
  const user = await requireAuthUser();

  const parsedTryoutId = safeIdSchema.safeParse(params?.tryoutId);
  if (!parsedTryoutId.success) {
    return { ok: false, error: "ID paket tryout tidak valid." };
  }

  const rl = await rateLimit(`tryout-start:${user.id}`, 15, 60);
  if (!rl.success) {
    return {
      ok: false,
      error: "Terlalu banyak permintaan memulai ujian. Silakan tunggu sebentar.",
    };
  }

  const tryout = await prisma.tryout.findUnique({
    where: { id: parsedTryoutId.data },
    include: {
      questions: {
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          section: true,
          type: true,
          content: true,
          imageUrl: true,
          options: {
            orderBy: { sortOrder: "asc" },
            select: {
              id: true,
              label: true,
              content: true,
              imageUrl: true,
            },
          },
        },
      },
    },
  });

  if (!tryout || (!tryout.isPublished && user.role !== "ADMIN")) {
    return { ok: false, error: "Paket tryout tidak ditemukan." };
  }

  const now = new Date();
  const freeLimit = tryout.freeQuestionLimit ?? tryout.questions.length;
  const accessibleQuestionIds = tryout.questions
    .filter((_, idx) => user.isPremium || idx + 1 <= freeLimit)
    .map((q) => q.id);

  const deadlineAt = new Date(
    now.getTime() + tryout.durationMinutes * 60 * 1000,
  );

  const attempt = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id} FOR UPDATE`;

    // Tutup otomatis attempt ONGOING lama yang batas waktunya sudah lewat
    await tx.tryoutAttempt.updateMany({
      where: {
        userId: user.id,
        tryoutId: tryout.id,
        status: "ONGOING",
        deadlineAt: { lte: now },
      },
      data: {
        status: "FINISHED",
        finishedAt: now,
      },
    });

    const existingInProgress = await tx.tryoutAttempt.findFirst({
      where: {
        userId: user.id,
        tryoutId: tryout.id,
        status: "ONGOING",
        deadlineAt: { gt: now },
      },
      orderBy: { startedAt: "desc" },
    });

    if (existingInProgress) {
      return existingInProgress;
    }

    const lastAttempt = await tx.tryoutAttempt.findFirst({
      where: { userId: user.id, tryoutId: tryout.id },
      orderBy: { attemptNumber: "desc" },
      select: { attemptNumber: true },
    });

    return tx.tryoutAttempt.create({
      data: {
        userId: user.id,
        tryoutId: tryout.id,
        attemptNumber: (lastAttempt?.attemptNumber ?? 0) + 1,
        status: "ONGOING",
        startedAt: now,
        deadlineAt,
        score: 0,
        correctCount: 0,
        wrongCount: 0,
        emptyCount: 0,
        questionOrder: accessibleQuestionIds,
      },
    });
  });

  // Kirim teks soal & opsi HANYA setelah sesi ONGOING tercatat di database (anti-inspect sebelum timer berjalan).
  // Kunci jawaban (isCorrect, score) dan pembahasan SAMA SEKALI TIDAK disertakan di sini.
  const allowedQuestionSet = new Set(
    attempt.questionOrder.length > 0
      ? attempt.questionOrder
      : accessibleQuestionIds,
  );

  const deliveredQuestions: StartedExamQuestionPayload[] = tryout.questions.map(
    (q, idx) => {
      const sortOrder = idx + 1;
      const isLocked =
        (!user.isPremium && sortOrder > freeLimit) ||
        !allowedQuestionSet.has(q.id);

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
    },
  );

  return {
    ok: true,
    attemptId: attempt.id,
    startedAtIso: attempt.startedAt.toISOString(),
    deadlineAtIso: attempt.deadlineAt.toISOString(),
    questions: deliveredQuestions,
  };
}

export async function submitTryoutAttemptAction(params: {
  tryoutId: string;
  tryoutSlug: string;
  attemptId?: string;
  answers: Record<string, string>; // questionId -> selectedOptionId
}): Promise<SubmitTryoutResult> {
  const user = await requireAuthUser();

  const rl = await rateLimit(`tryout-submit:${user.id}`, 10, 60);
  if (!rl.success) {
    return {
      ok: false,
      error: "Terlalu banyak pengiriman hasil ujian. Silakan tunggu sebentar.",
    };
  }

  const tryout = await prisma.tryout.findUnique({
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
  });

  if (!tryout || (!tryout.isPublished && user.role !== "ADMIN")) {
    return { ok: false, error: "Paket tryout tidak ditemukan." };
  }

  const freeLimit = tryout.freeQuestionLimit ?? tryout.questions.length;
  // Hanya nilai soal yang memang berhak diakses peserta (anti-manipulasi jawaban soal terkunci)
  const accessibleQuestions = tryout.questions.filter(
    (q, idx) => user.isPremium || idx + 1 <= freeLimit,
  );

  let totalScore = 0;
  let maxPossibleScore = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let emptyCount = 0;

  const sectionMap = new Map<string, SubmittedSectionBreakdown>();
  const reviewItems: NonNullable<SubmitTryoutResult["reviewItems"]> = [];
  const answerRowsToSave: Array<{
    questionId: string;
    selectedOptionIds: string[];
    isCorrect: boolean;
    score: number;
  }> = [];

  for (let idx = 0; idx < accessibleQuestions.length; idx++) {
    const q = accessibleQuestions[idx];
    const sortOrder = idx + 1;
    const secKey = (q.section || "UMUM").toUpperCase();
    const isWeighted = q.type === "WEIGHTED_CHOICE" || secKey.includes("TKP");

    const maxOptScore = isWeighted
      ? Math.max(5, ...q.options.map((o) => o.score))
      : Math.max(q.points || 5, ...q.options.map((o) => o.score));

    maxPossibleScore += maxOptScore;

    const selectedOptionId = params.answers[q.id] || null;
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

    if (chosenOpt) {
      answerRowsToSave.push({
        questionId: q.id,
        selectedOptionIds: [chosenOpt.id],
        isCorrect,
        score: earnedScore,
      });
    }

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
        score: isWeighted ? o.score : o.isCorrect ? o.score || q.points || 5 : 0,
        isCorrect: o.isCorrect || (isWeighted && o.score >= maxOptScore),
      })),
    });
  }

  // Validasi sesi pengerjaan & batas waktu di server secara atomik (anti-manipulasi & anti-double-submit)
  const now = new Date();
  const GRACE_PERIOD_MS = 2 * 60 * 1000;

  const attemptOutcome = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id} FOR UPDATE`;

    const activeAttempt = await tx.tryoutAttempt.findFirst({
      where: {
        ...(params.attemptId ? { id: params.attemptId } : {}),
        userId: user.id,
        tryoutId: tryout.id,
        status: "ONGOING",
      },
      orderBy: { startedAt: "desc" },
    });

    if (!activeAttempt) {
      return { kind: "missing" as const };
    }

    if (now.getTime() > activeAttempt.deadlineAt.getTime() + GRACE_PERIOD_MS) {
      await tx.tryoutAttempt.update({
        where: { id: activeAttempt.id },
        data: { status: "FINISHED", finishedAt: now },
      });
      return { kind: "expired" as const };
    }

    await tx.attemptAnswer.deleteMany({
      where: { attemptId: activeAttempt.id },
    });

    const saved = await tx.tryoutAttempt.update({
      where: { id: activeAttempt.id },
      data: {
        status: "FINISHED",
        finishedAt: now,
        score: totalScore,
        correctCount,
        wrongCount,
        emptyCount,
        questionOrder: accessibleQuestions.map((q) => q.id),
        ...(answerRowsToSave.length > 0
          ? {
              answers: {
                create: answerRowsToSave,
              },
            }
          : {}),
      },
    });

    return { kind: "ok" as const, attempt: saved };
  });

  if (attemptOutcome.kind === "missing") {
    return {
      ok: false,
      expired: true,
      error: "Sesi ujian tidak ditemukan atau sudah dikumpulkan sebelumnya.",
    };
  }

  if (attemptOutcome.kind === "expired") {
    return {
      ok: false,
      expired: true,
      error:
        "Waktu sesi ujian sebelumnya telah habis. Silakan mulai sesi simulasi baru.",
    };
  }

  const updatedAttempt = attemptOutcome.attempt;

  const rawSectionGrades =
    tryout.sectionPassingGrades &&
    typeof tryout.sectionPassingGrades === "object" &&
    !Array.isArray(tryout.sectionPassingGrades)
      ? (tryout.sectionPassingGrades as Record<string, number>)
      : null;

  const sectionEntries = rawSectionGrades
    ? Object.entries(rawSectionGrades).filter(
        ([k, v]) => k.trim().length > 0 && typeof v === "number" && Number.isFinite(v),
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

  revalidateTryoutPaths(params.tryoutSlug);

  return {
    ok: true,
    attemptId: updatedAttempt.id,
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
