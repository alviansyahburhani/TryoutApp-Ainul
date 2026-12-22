import { requireAuthUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { loadUserCompletedTryoutMap } from "@/lib/tryout-review-data";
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
        return dbTryouts.map((t, idx) => ({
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
          freeQuestionLimit: t.freeQuestionLimit ?? 5,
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
        }));
      })()
      : await (async () => {
        const dbTryouts = await prisma.tryout.findMany({
          where: { isPublished: true },
          orderBy: { sortOrder: "asc" },
          include: {
            _count: { select: { questions: true } },
          },
        });
        const completedMap = await loadUserCompletedTryoutMap(
          user.id,
          dbTryouts.map((t) => t.id),
        );
        return dbTryouts.map((t, idx) => {
          const completion = completedMap.get(t.id);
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
            freeQuestionLimit: t.freeQuestionLimit ?? 5,
            passingScore: t.passingScore ?? 311,
            questionCount: t._count.questions,
            // Jangan kirim isi teks soal Pro terkunci ke komponen client peserta
            questions: [],
            isPublished: t.isPublished,
            themeIdx: idx % 3,
            hasFinishedAttempt: completion?.hasFinishedAttempt ?? false,
            lastScore: completion?.lastScore ?? null,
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
