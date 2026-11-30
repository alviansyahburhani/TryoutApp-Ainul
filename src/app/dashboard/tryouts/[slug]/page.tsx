import { notFound } from "next/navigation";
import { requireAuthUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { getTryoutExtraMetaMap } from "@/app/actions/tryout-actions";
import {
  CatExamRoom,
  type ExamQuestionItem,
} from "@/components/tryouts/cat-exam-room";

export default async function TryoutDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await requireAuthUser();
  const isAdmin = user.role === "ADMIN";

  const [tryout, extraMetaMap] = await Promise.all([
    prisma.tryout.findUnique({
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
    }),
    getTryoutExtraMetaMap(),
  ]);

  if (!tryout || (!tryout.isPublished && !isAdmin)) {
    notFound();
  }

  const extra = extraMetaMap.get(tryout.id);
  const freeQuestionLimit = tryout.freeQuestionLimit ?? 5;

  // Logika Pembatasan Berdasarkan Nomor Soal (100% Anti-Inspect Element):
  // - Soal 1..freeQuestionLimit -> Terbuka untuk semua peserta
  // - Soal > freeQuestionLimit -> Hanya terbuka jika user.isPremium (termasuk Admin)
  //   Jika terkunci, server SAMA SEKALI TIDAK mengirim isi pertanyaan, gambar, maupun teks opsi jawaban ke browser.
  const questions: ExamQuestionItem[] = tryout.questions.map((q, idx) => {
    const sortOrder = idx + 1;
    const isLocked = !user.isPremium && sortOrder > freeQuestionLimit;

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
        coverUrl: extra?.coverUrl ?? null,
        durationMinutes: tryout.durationMinutes,
        freeQuestionLimit,
        passingScore: tryout.passingScore ?? 311,
        isPublished: tryout.isPublished,
      }}
      questions={questions}
      isAdmin={isAdmin}
      isPremium={user.isPremium}
    />
  );
}
