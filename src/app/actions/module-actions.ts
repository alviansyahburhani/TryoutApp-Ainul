"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

export type ModuleActionState = {
  error?: string;
  success?: string;
  fieldErrors?: {
    title?: string;
    category?: string;
    authorName?: string;
    description?: string;
    freeChapterLimit?: string;
  };
};

export type ChapterActionState = {
  error?: string;
  success?: string;
  fieldErrors?: {
    title?: string;
    body?: string;
    pdfUrl?: string;
    videoUrl?: string;
  };
};

// =====================================================================
//  SHARED HELPERS & VALIDATION SCHEMAS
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

const moduleFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Judul modul minimal 3 karakter")
    .max(120, "Judul modul maksimal 120 karakter"),
  category: z
    .string()
    .trim()
    .min(2, "Kategori wajib diisi (contoh: TWK KEDINASAN, TIU NUMERIK, TKP)")
    .max(40, "Kategori maksimal 40 karakter"),
  authorName: z
    .string()
    .trim()
    .min(2, "Nama pembuat modul minimal 2 karakter")
    .max(60, "Nama pembuat modul maksimal 60 karakter"),
  description: z
    .string()
    .trim()
    .min(10, "Deskripsi modul minimal 10 karakter")
    .max(400, "Deskripsi modul maksimal 400 karakter"),
  coverUrl: z.string().trim().optional().or(z.literal("")),
  freeChapterLimit: z.coerce
    .number()
    .int()
    .min(0, "Minimal 0 bab gratis")
    .max(100, "Maksimal 100 bab gratis"),
  isPublished: z.boolean(),
});

const chapterSchema = z.object({
  moduleId: z.string().min(1),
  moduleSlug: z.string().min(1),
  title: z
    .string()
    .trim()
    .min(3, "Judul bab minimal 3 karakter")
    .max(120, "Judul bab maksimal 120 karakter"),
  body: z.string().trim().optional().or(z.literal("")),
  pdfUrl: z
    .string()
    .trim()
    .min(5, "Silakan pilih file PDF materi untuk bab ini"),
  videoUrl: z.string().trim().optional().or(z.literal("")),
});

let authorColumnEnsured = false;

/**
 * Memastikan kolom `authorName` tersedia di tabel `modules` (satu sumber fungsi, tanpa duplikasi).
 */
export async function ensureModuleAuthorColumn() {
  if (authorColumnEnsured) return;
  try {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "modules" ADD COLUMN IF NOT EXISTS "authorName" TEXT DEFAULT 'Tim Mentor Alumni';`,
    );
    authorColumnEnsured = true;
  } catch {
    // Ignore if already exists
  }
}

/**
 * Mengambil peta `moduleId -> authorName` dari database secara terpusat
 * untuk digunakan baik di halaman `/dashboard` maupun `/dashboard/modules`.
 */
export async function getModuleAuthorMap(): Promise<Map<string, string>> {
  await ensureModuleAuthorColumn();
  const rows = await prisma
    .$queryRaw<Array<{ id: string; authorName: string | null }>>`
      SELECT "id", "authorName" FROM "modules"
    `
    .catch(() => [] as Array<{ id: string; authorName: string | null }>);

  return new Map(
    rows.map((r) => [r.id, r.authorName?.trim() || "Tim Mentor Alumni"]),
  );
}

/**
 * Mengubah error validasi Zod menjadi objek `fieldErrors` per kolom input.
 */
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

/**
 * Mem-parsing JSON daftar bab PDF yang dikirim dari form Tambah Modul maupun Edit Modul.
 */
function parseChaptersJson(
  rawValue: FormDataEntryValue | null,
): Array<{ title: string; pdfUrl: string }> {
  if (typeof rawValue !== "string" || !rawValue.trim().startsWith("[")) {
    return [];
  }
  try {
    const parsed = JSON.parse(rawValue) as Array<{
      title?: string;
      pdfUrl?: string;
    }>;
    return parsed
      .map((c) => ({
        title: String(c.title ?? "").trim(),
        pdfUrl: String(c.pdfUrl ?? "").trim(),
      }))
      .filter((c) => c.title.length >= 2 && c.pdfUrl.length >= 5);
  } catch {
    return [];
  }
}

/**
 * Merevalidasi seluruh path yang menampilkan data modul secara konsisten.
 */
function revalidateModulePaths(slug?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/modules");
  if (slug) {
    revalidatePath(`/dashboard/modules/${slug}`);
  }
}

// =====================================================================
//  1. BUAT MODUL BARU (ADMIN)
// =====================================================================
export async function createModuleAction(
  _prev: ModuleActionState,
  formData: FormData,
): Promise<ModuleActionState> {
  const admin = await requireAdminUser();
  await ensureModuleAuthorColumn();

  const parsed = moduleFormSchema.safeParse({
    title: formData.get("title"),
    category: formData.get("category"),
    authorName: formData.get("authorName") || "Tim Mentor Alumni",
    description: formData.get("description"),
    coverUrl: formData.get("coverUrl") ?? "",
    freeChapterLimit: formData.get("freeChapterLimit") ?? 1,
    isPublished: formData.get("isPublished") === "on",
  });

  if (!parsed.success) {
    return {
      fieldErrors: extractFieldErrors<
        NonNullable<ModuleActionState["fieldErrors"]>
      >(parsed.error.issues),
    };
  }

  const baseSlug = slugify(parsed.data.title) || "modul";
  const uniqueSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
  const count = await prisma.module.count();
  const importedChapters = parseChaptersJson(formData.get("chaptersJson"));

  const created = await prisma.module.create({
    data: {
      slug: uniqueSlug,
      title: parsed.data.title,
      category: parsed.data.category.toUpperCase(),
      description: parsed.data.description,
      coverUrl: parsed.data.coverUrl || null,
      freeChapterLimit: parsed.data.freeChapterLimit,
      isPublished: parsed.data.isPublished,
      sortOrder: count,
      ...(importedChapters.length > 0
        ? {
          chapters: {
            create: importedChapters.map((ch, idx) => ({
              title: ch.title,
              sortOrder: idx + 1,
              isPublished: true,
              pdfUrl: ch.pdfUrl,
              content: { body: "" },
            })),
          },
        }
        : {}),
    },
  });

  await prisma.$executeRaw`UPDATE "modules" SET "authorName" = ${parsed.data.authorName} WHERE "id" = ${created.id}`;

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "MODULE_CREATED",
      targetType: "Module",
      targetId: created.id,
      meta: {
        title: created.title,
        freeChapterLimit: created.freeChapterLimit,
        importedChaptersCount: importedChapters.length,
      },
    },
  });

  revalidateModulePaths(created.slug);

  return {
    success:
      importedChapters.length > 0
        ? `Modul beserta ${importedChapters.length} bab materi dari PDF berhasil dibuat!`
        : "Modul berhasil dibuat!",
  };
}

// =====================================================================
//  2. UPDATE BATAS BAB GRATIS & STATUS PUBLISH MODUL (ADMIN)
// =====================================================================
export async function updateModuleSettingsAction(formData: FormData) {
  const admin = await requireAdminUser();

  const moduleId = String(formData.get("moduleId") ?? "");
  const freeChapterLimit = Math.max(
    0,
    Number(formData.get("freeChapterLimit") ?? 1),
  );
  const isPublished = formData.get("isPublished") === "on";

  if (!moduleId) return;

  const updated = await prisma.module.update({
    where: { id: moduleId },
    data: { freeChapterLimit, isPublished },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "MODULE_SETTINGS_UPDATED",
      targetType: "Module",
      targetId: updated.id,
      meta: { freeChapterLimit, isPublished },
    },
  });

  revalidateModulePaths(updated.slug);
}

// =====================================================================
//  2B. EDIT PENUH MODUL & KELOLA BAB DARI KARTU MODUL (ADMIN)
// =====================================================================
export async function updateModuleFullAction(
  _prev: ModuleActionState,
  formData: FormData,
): Promise<ModuleActionState> {
  const admin = await requireAdminUser();
  await ensureModuleAuthorColumn();

  const moduleId = String(formData.get("moduleId") ?? "");
  if (!moduleId) {
    return { error: "ID Modul tidak ditemukan." };
  }

  const parsed = moduleFormSchema.safeParse({
    title: formData.get("title"),
    category: formData.get("category"),
    authorName: formData.get("authorName") || "Tim Mentor Alumni",
    description: formData.get("description"),
    coverUrl: formData.get("coverUrl") ?? "",
    freeChapterLimit: formData.get("freeChapterLimit") ?? 1,
    isPublished: formData.get("isPublished") === "on",
  });

  if (!parsed.success) {
    return {
      fieldErrors: extractFieldErrors<
        NonNullable<ModuleActionState["fieldErrors"]>
      >(parsed.error.issues),
    };
  }

  const newChapters = parseChaptersJson(formData.get("chaptersJson"));
  const existingChapterCount = await prisma.moduleChapter.count({
    where: { moduleId },
  });

  const updated = await prisma.module.update({
    where: { id: moduleId },
    data: {
      title: parsed.data.title,
      category: parsed.data.category.toUpperCase(),
      description: parsed.data.description,
      coverUrl: parsed.data.coverUrl || null,
      freeChapterLimit: parsed.data.freeChapterLimit,
      isPublished: parsed.data.isPublished,
      ...(newChapters.length > 0
        ? {
          chapters: {
            create: newChapters.map((ch, idx) => ({
              title: ch.title,
              sortOrder: existingChapterCount + idx + 1,
              isPublished: true,
              pdfUrl: ch.pdfUrl,
              content: { body: "" },
            })),
          },
        }
        : {}),
    },
  });

  await prisma.$executeRaw`UPDATE "modules" SET "authorName" = ${parsed.data.authorName} WHERE "id" = ${updated.id}`;

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "MODULE_UPDATED",
      targetType: "Module",
      targetId: updated.id,
      meta: {
        title: updated.title,
        freeChapterLimit: updated.freeChapterLimit,
        addedChapters: newChapters.length,
      },
    },
  });

  revalidateModulePaths(updated.slug);

  return {
    success:
      newChapters.length > 0
        ? `Perubahan modul & ${newChapters.length} bab baru berhasil disimpan!`
        : "Perubahan modul berhasil disimpan!",
  };
}

// =====================================================================
//  2C. TOGGLE CEPAT PUBLISH / DRAFT DARI KARTU MODUL (ADMIN)
// =====================================================================
export async function toggleModulePublishAction(
  moduleId: string,
  nextPublished: boolean,
) {
  const admin = await requireAdminUser();
  const updated = await prisma.module.update({
    where: { id: moduleId },
    data: { isPublished: nextPublished },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "MODULE_PUBLISH_TOGGLED",
      targetType: "Module",
      targetId: updated.id,
      meta: { isPublished: nextPublished },
    },
  });

  revalidateModulePaths(updated.slug);
}

// =====================================================================
//  3. HAPUS MODUL (ADMIN)
// =====================================================================
export async function deleteModuleAction(moduleId: string) {
  const admin = await requireAdminUser();
  await prisma.module.delete({ where: { id: moduleId } });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "MODULE_DELETED",
      targetType: "Module",
      targetId: moduleId,
    },
  });

  revalidateModulePaths();
}

// =====================================================================
//  4. TAMBAH BAB MATERI KE DALAM MODUL (ADMIN)
// =====================================================================
export async function createChapterAction(
  _prev: ChapterActionState,
  formData: FormData,
): Promise<ChapterActionState> {
  const admin = await requireAdminUser();

  const parsed = chapterSchema.safeParse({
    moduleId: formData.get("moduleId"),
    moduleSlug: formData.get("moduleSlug"),
    title: formData.get("title"),
    body: formData.get("body"),
    pdfUrl: formData.get("pdfUrl") ?? "",
    videoUrl: formData.get("videoUrl") ?? "",
  });

  if (!parsed.success) {
    return {
      fieldErrors: extractFieldErrors<
        NonNullable<ChapterActionState["fieldErrors"]>
      >(parsed.error.issues),
    };
  }

  const chapterCount = await prisma.moduleChapter.count({
    where: { moduleId: parsed.data.moduleId },
  });
  const nextSortOrder = chapterCount + 1;

  const created = await prisma.moduleChapter.create({
    data: {
      moduleId: parsed.data.moduleId,
      title: parsed.data.title,
      content: { body: parsed.data.body },
      pdfUrl: parsed.data.pdfUrl || null,
      videoUrl: parsed.data.videoUrl || null,
      sortOrder: nextSortOrder,
      isPublished: true,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "CHAPTER_CREATED",
      targetType: "ModuleChapter",
      targetId: created.id,
      meta: { title: created.title, sortOrder: nextSortOrder },
    },
  });

  revalidateModulePaths(parsed.data.moduleSlug);

  return { success: `Bab ${nextSortOrder} berhasil ditambahkan!` };
}

// =====================================================================
//  5. HAPUS BAB MATERI & URUTKAN ULANG NOMOR BAB (ADMIN)
// =====================================================================
export async function deleteChapterAction(
  chapterId: string,
  moduleId: string,
  moduleSlug: string,
) {
  await requireAdminUser();

  await prisma.moduleChapter.delete({
    where: { id: chapterId },
  });

  // Rapikan ulang nomor urut bab (1, 2, 3...)
  const remaining = await prisma.moduleChapter.findMany({
    where: { moduleId },
    orderBy: { sortOrder: "asc" },
    select: { id: true },
  });

  await Promise.all(
    remaining.map((ch, idx) =>
      prisma.moduleChapter.update({
        where: { id: ch.id },
        data: { sortOrder: idx + 1 },
      }),
    ),
  );

  revalidateModulePaths(moduleSlug);
}
