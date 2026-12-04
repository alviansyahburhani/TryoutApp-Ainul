import { requireAuthUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import {
  ModulesCatalog,
  type CatalogModuleItem,
} from "@/components/modules/modules-catalog";

export default async function ModulesListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const user = await requireAuthUser();
  const isAdmin = user.role === "ADMIN";

  const modules: CatalogModuleItem[] = isAdmin
    ? await (async () => {
        const dbModules = await prisma.module.findMany({
          orderBy: { sortOrder: "asc" },
          include: {
            chapters: {
              orderBy: { sortOrder: "asc" },
              select: {
                id: true,
                sortOrder: true,
                title: true,
                pdfUrl: true,
              },
            },
          },
        });
        return dbModules.map((m, idx) => ({
          id: m.id,
          slug: m.slug,
          title: m.title,
          category: m.category ?? "MODUL KEDINASAN",
          authorName: m.authorName?.trim() || "Tim Mentor Alumni",
          description:
            m.description ??
            "Pelajari konsep inti, rumus cepat, dan rangkuman materi terkurasi beserta latihan soal per bab.",
          coverUrl: m.coverUrl ?? null,
          freeChapterLimit: m.freeChapterLimit,
          chapterCount: m.chapters.length,
          chapters: m.chapters,
          isPublished: m.isPublished,
          themeIdx: idx % 3,
        }));
      })()
    : await (async () => {
        const dbModules = await prisma.module.findMany({
          where: { isPublished: true },
          orderBy: { sortOrder: "asc" },
          include: {
            _count: { select: { chapters: true } },
          },
        });
        return dbModules.map((m, idx) => ({
          id: m.id,
          slug: m.slug,
          title: m.title,
          category: m.category ?? "MODUL KEDINASAN",
          authorName: m.authorName?.trim() || "Tim Mentor Alumni",
          description:
            m.description ??
            "Pelajari konsep inti, rumus cepat, dan rangkuman materi terkurasi beserta latihan soal per bab.",
          coverUrl: m.coverUrl ?? null,
          freeChapterLimit: m.freeChapterLimit,
          chapterCount: m._count.chapters,
          // Jangan kirim pdfUrl bab Pro ke komponen client peserta
          chapters: [],
          isPublished: m.isPublished,
          themeIdx: idx % 3,
        }));
      })();

  return (
    <ModulesCatalog
      modules={modules}
      isAdmin={isAdmin}
      initialQuery={q}
    />
  );
}
