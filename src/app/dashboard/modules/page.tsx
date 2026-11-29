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

  const dbModules = await prisma.module.findMany({
    where: isAdmin ? {} : { isPublished: true },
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

  const modules: CatalogModuleItem[] = dbModules.map((m, idx) => ({
    id: m.id,
    slug: m.slug,
    title: m.title,
    category: m.category ?? "MODUL KEDINASAN",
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

  return (
    <ModulesCatalog
      modules={modules}
      isAdmin={isAdmin}
      initialQuery={q}
    />
  );
}
