"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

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
    .min(1, "Link tujuan tombol wajib diisi"),
  imageUrl: z
    .string()
    .trim()
    .min(5, "Silakan pilih gambar dari perangkat atau masukkan URL gambar"),
});

export async function createBannerAction(
  _prev: BannerActionState,
  formData: FormData,
): Promise<BannerActionState> {
  const admin = await requireAdminUser();

  const parsed = bannerSchema.safeParse({
    heading: formData.get("heading"),
    description: formData.get("description"),
    buttonText: formData.get("buttonText") || "Continue Learning",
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
    const count = await prisma.dashboardBanner.count();
    const created = await prisma.dashboardBanner.create({
      data: {
        ...parsed.data,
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
      error:
        "Gagal menyimpan ke database. Pastikan kamu sudah menjalankan 'npx prisma migrate dev' & 'npx prisma generate'.",
    };
  }
}

export async function deleteBannerAction(bannerId: string) {
  const admin = await requireAdminUser();
  try {
    await prisma.dashboardBanner.delete({
      where: { id: bannerId },
    });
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
