import { notFound } from "next/navigation";
import { requireAuthUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import {
  ModuleReader,
  type ReaderChapterItem,
} from "@/components/modules/module-reader";

export default async function ModuleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await requireAuthUser();
  const isAdmin = user.role === "ADMIN";

  const mod = await prisma.module.findUnique({
    where: { slug },
    include: {
      chapters: {
        where: isAdmin ? {} : { isPublished: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  if (!mod || (!mod.isPublished && !isAdmin)) {
    notFound();
  }

  // Catat progres bahwa peserta ini telah membuka/mempelajari modul ini di database
  const alreadyStudied = await prisma.auditLog.findFirst({
    where: {
      actorId: user.id,
      action: "MODULE_STUDIED",
      targetType: "Module",
      targetId: mod.id,
    },
    select: { id: true },
  });

  if (!alreadyStudied) {
    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: "MODULE_STUDIED",
        targetType: "Module",
        targetId: mod.id,
        meta: { slug: mod.slug, title: mod.title },
      },
    });
  }

  // Logika Pembatasan Akses Bab:
  // - Bab urutan 1..freeChapterLimit -> Terbuka untuk semua peserta
  // - Bab > freeChapterLimit -> Hanya terbuka jika user.isPremium (termasuk Admin)
  const chapters: ReaderChapterItem[] = mod.chapters.map((ch, idx) => {
    const rawContent = ch.content as { body?: string } | null;
    const displayOrder = idx + 1;
    const isLocked = !user.isPremium && displayOrder > mod.freeChapterLimit;

    return {
      id: ch.id,
      sortOrder: displayOrder,
      title: ch.title,
      // Jangan kirim isi materi bab terkunci ke browser peserta gratis (keamanan sisi server!)
      body: isLocked
        ? ""
        : (rawContent?.body ?? "Materi belum diisi oleh Admin."),
      pdfUrl: isLocked
        ? null
        : ch.pdfUrl
          ? `/api/modules/chapters/${ch.id}/pdf`
          : null,
      videoUrl: isLocked ? null : ch.videoUrl,
      isLocked,
    };
  });

  return (
    <ModuleReader
      moduleData={{
        id: mod.id,
        slug: mod.slug,
        title: mod.title,
        category: mod.category ?? "MODUL KEDINASAN",
        description: mod.description ?? "",
        coverUrl: mod.coverUrl ?? null,
        freeChapterLimit: mod.freeChapterLimit,
        isPublished: mod.isPublished,
      }}
      chapters={chapters}
      isAdmin={isAdmin}
      isPremium={user.isPremium}
    />
  );
}
