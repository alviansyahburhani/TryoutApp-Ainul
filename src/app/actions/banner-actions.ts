"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import { deleteFileFromStorage } from "@/lib/storage";

export type BannerActionState = {
  error?: string;
  success?: string;
  fieldErrors?: {
    heading?: string;
    description?: string;
    buttonText?: string;
    buttonLink?: string;
    imageUrl?: string;
  };
};

const bannerSchema = z.object({
  id: z.string().trim().optional(),
  heading: z
    .string()
    .trim()
    .min(3, "Heading minimal 3 karakter")
    .max(90, "Heading maksimal 90 karakter"),
  description: z
    .string()
    .trim()
    .min(5, "Teks normal minimal 5 karakter")
    .max(220, "Teks normal maksimal 220 karakter"),
  buttonText: z
    .string()
    .trim()
    .min(2, "Teks tombol minimal 2 karakter")
    .max(30, "Teks tombol maksimal 30 karakter"),
  buttonLink: z
    .string()
    .trim()
    .min(1, "Link tujuan tombol wajib diisi")
    .refine(
      (val) =>
        (val.startsWith("/") &&
          !val.startsWith("//") &&
          !val.startsWith("/\\")) ||
        val.startsWith("https://"),
      "Link tombol harus berupa path internal (mis. /dashboard/modules) atau URL https://",
    ),
  imageUrl: z
    .string()
    .trim()
    .min(5, "Silakan pilih gambar dari perangkat atau masukkan URL gambar")
    .refine(
      (val) =>
        (val.startsWith("/uploads/") && !val.includes("..")) ||
        val.startsWith("https://") ||
        /^data:image\/(jpeg|jpg|png|webp|gif);base64,[a-zA-Z0-9+/=]+$/.test(
          val,
        ),
      "URL gambar harus berasal dari upload aplikasi atau URL https:// yang aman",
    ),
});

export async function saveBannerAction(
  _prev: BannerActionState,
  formData: FormData,
): Promise<BannerActionState> {
  const admin = await requireAdminUser();

  const rawId = String(formData.get("id") || "").trim();
  const parsed = bannerSchema.safeParse({
    id: rawId || undefined,
    heading: formData.get("heading"),
    description: formData.get("description"),
    buttonText: formData.get("buttonText") || "Mulai Belajar",
    buttonLink: formData.get("buttonLink") || "/dashboard/modules",
    imageUrl: formData.get("imageUrl"),
  });

  if (!parsed.success) {
    const fieldErrors: NonNullable<BannerActionState["fieldErrors"]> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof typeof fieldErrors | undefined;
      if (key && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return { fieldErrors };
  }

  try {
    const { id, ...data } = parsed.data;

    if (id && !id.startsWith("default-")) {
      const existing = await prisma.dashboardBanner.findUnique({
        where: { id },
        select: { imageUrl: true },
      });

      const updated = await prisma.dashboardBanner.update({
        where: { id },
        data,
      });

      if (existing?.imageUrl && existing.imageUrl !== data.imageUrl) {
        await deleteFileFromStorage(existing.imageUrl);
      }

      await prisma.auditLog.create({
        data: {
          actorId: admin.id,
          action: "BANNER_UPDATED",
          targetType: "DashboardBanner",
          targetId: updated.id,
          meta: { heading: updated.heading },
        },
      });

      revalidatePath("/dashboard");
      return { success: "Slide banner berhasil diperbarui!" };
    }

    const count = await prisma.dashboardBanner.count();
    const created = await prisma.dashboardBanner.create({
      data: {
        ...data,
        sortOrder: count,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: "BANNER_CREATED",
        targetType: "DashboardBanner",
        targetId: created.id,
        meta: { heading: created.heading },
      },
    });

    revalidatePath("/dashboard");
    return { success: "Slide banner baru berhasil ditambahkan!" };
  } catch {
    return {
      error: "Gagal menyimpan slide banner ke database.",
    };
  }
}

// Pertahankan alias agar kompatibel bila ada pemanggilan lama
export const createBannerAction = saveBannerAction;

export async function deleteBannerAction(bannerId: string) {
  const admin = await requireAdminUser();
  try {
    const existing = await prisma.dashboardBanner.findUnique({
      where: { id: bannerId },
      select: { imageUrl: true },
    });

    await prisma.dashboardBanner.delete({
      where: { id: bannerId },
    });

    if (existing?.imageUrl) {
      await deleteFileFromStorage(existing.imageUrl);
    }
    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: "BANNER_DELETED",
        targetType: "DashboardBanner",
        targetId: bannerId,
      },
    });
    revalidatePath("/dashboard");
  } catch {
    // Abaikan jika ID adalah preview bawaan
  }
}
