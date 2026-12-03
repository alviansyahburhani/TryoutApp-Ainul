"use server";

import { revalidatePath } from "next/cache";
import { requireAdminUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

const DEFAULT_LANDING_HERO_IMAGE = "/images/hero-mentor.jpg";
const DEFAULT_ANNOUNCEMENT_TEXT =
  "Persiapan SKD Kedinasan & Simulasi CAT Terpadu — Daftar Gratis Sekarang";

export type LandingHeroImageActionResult = {
  ok: boolean;
  imageUrl?: string;
  announcementText?: string;
  message?: string;
  error?: string;
};

export type LandingHeroConfigData = {
  imageUrl: string;
  announcementText: string;
  isCustomImage: boolean;
  isCustomAnnouncement: boolean;
};

/**
 * Mengambil konfigurasi Hero & Bilah Notifikasi Landing Page terbaru dari database.
 */
export async function getLandingHeroConfig(): Promise<LandingHeroConfigData> {
  try {
    const latestLog = await prisma.auditLog.findFirst({
      where: {
        action: {
          in: ["LANDING_SETTINGS_UPDATED", "LANDING_HERO_IMAGE_SET"],
        },
        targetType: "LandingHero",
      },
      orderBy: { createdAt: "desc" },
      select: { meta: true },
    });

    const meta = latestLog?.meta as {
      imageUrl?: unknown;
      announcementText?: unknown;
    } | null;

    const savedUrl =
      typeof meta?.imageUrl === "string" ? meta.imageUrl.trim() : "";
    const savedAnnouncement =
      typeof meta?.announcementText === "string"
        ? meta.announcementText.trim()
        : "";

    return {
      imageUrl: savedUrl || DEFAULT_LANDING_HERO_IMAGE,
      announcementText: savedAnnouncement || DEFAULT_ANNOUNCEMENT_TEXT,
      isCustomImage:
        Boolean(savedUrl) && savedUrl !== DEFAULT_LANDING_HERO_IMAGE,
      isCustomAnnouncement:
        Boolean(savedAnnouncement) &&
        savedAnnouncement !== DEFAULT_ANNOUNCEMENT_TEXT,
    };
  } catch {
    return {
      imageUrl: DEFAULT_LANDING_HERO_IMAGE,
      announcementText: DEFAULT_ANNOUNCEMENT_TEXT,
      isCustomImage: false,
      isCustomAnnouncement: false,
    };
  }
}

export async function getLandingHeroImageUrl(): Promise<string> {
  const cfg = await getLandingHeroConfig();
  return cfg.imageUrl;
}

/**
 * Menyimpan Gambar Hero dan/atau Teks Notifikasi Landing Page oleh Admin.
 */
export async function saveLandingHeroImageAction(input: {
  imageUrl: string;
  announcementText?: string;
}): Promise<LandingHeroImageActionResult> {
  try {
    const admin = await requireAdminUser();
    const cleanUrl = input.imageUrl.trim();

    if (!cleanUrl) {
      return {
        ok: false,
        error: "Pilih file gambar atau tempel URL gambar terlebih dahulu.",
      };
    }

    const isAllowedPath =
      cleanUrl.startsWith("/") ||
      cleanUrl.startsWith("https://") ||
      cleanUrl.startsWith("http://");

    if (!isAllowedPath) {
      return {
        ok: false,
        error:
          "Format URL gambar tidak valid. Gunakan unggahan file atau URL diawali https://.",
      };
    }

    // Pertahankan teks notifikasi sebelumnya bila pemanggil hanya mengubah gambar
    const current = await getLandingHeroConfig();
    const nextAnnouncement =
      typeof input.announcementText === "string"
        ? input.announcementText.trim().slice(0, 160) ||
          DEFAULT_ANNOUNCEMENT_TEXT
        : current.announcementText;

    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: "LANDING_SETTINGS_UPDATED",
        targetType: "LandingHero",
        targetId: "landing-hero",
        meta: {
          imageUrl: cleanUrl,
          announcementText: nextAnnouncement,
        },
      },
    });

    revalidatePath("/");
    revalidatePath("/dashboard");

    return {
      ok: true,
      imageUrl: cleanUrl,
      announcementText: nextAnnouncement,
      message: "Tampilan Hero & Notifikasi Landing Page berhasil diperbarui.",
    };
  } catch {
    return {
      ok: false,
      error: "Gagal menyimpan pengaturan Landing Page ke database.",
    };
  }
}

export async function resetLandingHeroImageAction(): Promise<LandingHeroImageActionResult> {
  return saveLandingHeroImageAction({
    imageUrl: DEFAULT_LANDING_HERO_IMAGE,
    announcementText: DEFAULT_ANNOUNCEMENT_TEXT,
  });
}
