import { requireAuthUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { getTryoutExtraMetaMap } from "@/app/actions/tryout-actions";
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

  const [dbTryouts, extraMetaMap] = await Promise.all([
    prisma.tryout.findMany({
      where: isAdmin ? {} : { isPublished: true },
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
    }),
    getTryoutExtraMetaMap(),
  ]);

  const tryouts: CatalogTryoutItem[] = dbTryouts.map((t, idx) => {
    const extra = extraMetaMap.get(t.id);
    return {
      id: t.id,
      slug: t.slug,
      title: t.title,
      category: t.category ?? "SKD CAT",
      authorName: extra?.authorName ?? "Tim Mentor Alumni",
      description:
        t.description ??
        "Simulasi CAT dengan sistem timer waktu nyata, bobot penilaian resmi, dan pembahasan lengkap.",
      coverUrl: extra?.coverUrl ?? null,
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
    };
  });

  return (
    <TryoutsCatalog
      tryouts={tryouts}
      isAdmin={isAdmin}
      initialQuery={q}
    />
  );
}
