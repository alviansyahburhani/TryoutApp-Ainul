"use server";

import { revalidatePath } from "next/cache";
import { requireAdminUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

const LEGACY_DUMMY_HERO_IMAGE = "/images/hero-mentor.jpg";
const DEFAULT_ANNOUNCEMENT_TEXT =
  "Persiapan SKD Kedinasan & Simulasi CAT Terpadu — Daftar Gratis Sekarang";

export type LandingStatsOverride = {
  modulesCount?: number | null;
  tryoutsCount?: number | null;
  questionsCount?: number | null;
  participantsCount?: number | null;
};

export type LandingHeroImageActionResult = {
  ok: boolean;
  imageUrl?: string;
  announcementText?: string;
  statsOverride?: LandingStatsOverride;
  message?: string;
  error?: string;
};

export type LandingHeroConfigData = {
  imageUrl: string;
  announcementText: string;
  statsOverride: LandingStatsOverride;
  isCustomImage: boolean;
  isCustomAnnouncement: boolean;
};

function sanitizePositiveIntOrNull(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.min(9_999_999, Math.round(num));
}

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
      statsOverride?: Record<string, unknown> | null;
    } | null;

    const rawSavedUrl =
      typeof meta?.imageUrl === "string" ? meta.imageUrl.trim() : "";
    const savedUrl =
      rawSavedUrl === LEGACY_DUMMY_HERO_IMAGE ? "" : rawSavedUrl;
    const savedAnnouncement =
      typeof meta?.announcementText === "string"
        ? meta.announcementText.trim()
        : "";
    const rawStats = meta?.statsOverride ?? null;
    const statsOverride: LandingStatsOverride = {
      modulesCount: sanitizePositiveIntOrNull(rawStats?.modulesCount),
      tryoutsCount: sanitizePositiveIntOrNull(rawStats?.tryoutsCount),
      questionsCount: sanitizePositiveIntOrNull(rawStats?.questionsCount),
      participantsCount: sanitizePositiveIntOrNull(rawStats?.participantsCount),
    };

    return {
      imageUrl: savedUrl,
      announcementText: savedAnnouncement || DEFAULT_ANNOUNCEMENT_TEXT,
      statsOverride,
      isCustomImage: Boolean(savedUrl),
      isCustomAnnouncement:
        Boolean(savedAnnouncement) &&
        savedAnnouncement !== DEFAULT_ANNOUNCEMENT_TEXT,
    };
  } catch {
    return {
      imageUrl: "",
      announcementText: DEFAULT_ANNOUNCEMENT_TEXT,
      statsOverride: {},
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
  statsOverride?: LandingStatsOverride;
}): Promise<LandingHeroImageActionResult> {
  try {
    const admin = await requireAdminUser();
    const cleanUrl = input.imageUrl.trim();

    if (cleanUrl.length > 0) {
      const isAllowedPath =
        cleanUrl.startsWith("/") ||
        cleanUrl.startsWith("https://") ||
        cleanUrl.startsWith("http://");

      if (!isAllowedPath) {
        return {
          ok: false,
          error:
            "Format URL gambar tidak valid. Gunakan unggahan file, URL https://, atau kosongkan untuk warna biru polos.",
        };
      }
    }

    // Pertahankan teks notifikasi & override statistik sebelumnya bila pemanggil hanya mengubah gambar
    const current = await getLandingHeroConfig();
    const nextAnnouncement =
      typeof input.announcementText === "string"
        ? input.announcementText.trim().slice(0, 160) ||
          DEFAULT_ANNOUNCEMENT_TEXT
        : current.announcementText;

    const nextStatsOverride: LandingStatsOverride = input.statsOverride
      ? {
          modulesCount: sanitizePositiveIntOrNull(
            input.statsOverride.modulesCount,
          ),
          tryoutsCount: sanitizePositiveIntOrNull(
            input.statsOverride.tryoutsCount,
          ),
          questionsCount: sanitizePositiveIntOrNull(
            input.statsOverride.questionsCount,
          ),
          participantsCount: sanitizePositiveIntOrNull(
            input.statsOverride.participantsCount,
          ),
        }
      : current.statsOverride;

    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: "LANDING_SETTINGS_UPDATED",
        targetType: "LandingHero",
        targetId: "landing-hero",
        meta: {
          imageUrl: cleanUrl,
          announcementText: nextAnnouncement,
          statsOverride: nextStatsOverride,
        },
      },
    });

    revalidatePath("/");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/landing");

    return {
      ok: true,
      imageUrl: cleanUrl,
      announcementText: nextAnnouncement,
      statsOverride: nextStatsOverride,
      message: "Pengaturan Landing Page berhasil diperbarui.",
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
    imageUrl: "",
    announcementText: DEFAULT_ANNOUNCEMENT_TEXT,
    statsOverride: {
      modulesCount: null,
      tryoutsCount: null,
      questionsCount: null,
      participantsCount: null,
    },
  });
}

// =====================================================================
//  PENGATURAN SECTION "CARA KERJA" (STEP-BY-STEP + GAMBAR PER STEP)
// =====================================================================

export type LandingHowItWorksStep = {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
};

export type LandingHowItWorksConfigData = {
  heading: string;
  steps: LandingHowItWorksStep[];
  isCustom: boolean;
};

export type LandingHowItWorksActionResult = {
  ok: boolean;
  data?: LandingHowItWorksConfigData;
  message?: string;
  error?: string;
};

const DEFAULT_HOW_IT_WORKS_HEADING = "Panduan Mudah Memulai Belajar";

const DEFAULT_HOW_IT_WORKS_STEPS: LandingHowItWorksStep[] = [
  {
    id: "step-1",
    title: "Daftar Akun Gratis",
    description:
      "Buat akun peserta dalam hitungan detik menggunakan email aktif atau Google tanpa biaya pendaftaran.",
    imageUrl: "",
  },
  {
    id: "step-2",
    title: "Pelajari Modul & Coba CAT",
    description:
      "Baca bab awal modul PDF dan kerjakan simulasi tryout gratis untuk mengukur kesiapan awalmu.",
    imageUrl: "",
  },
  {
    id: "step-3",
    title: "Upgrade Paket Pro",
    description:
      "Pilih paket belajar sesuai targetmu, bayar mudah via QRIS atau transfer bank, lalu terima invoice resmi ber-QR.",
    imageUrl: "",
  },
  {
    id: "step-4",
    title: "Evaluasi Skor & Diskusi Mentor",
    description:
      "Pantau analisis Passing Grade setiap selesai latihan dan diskusikan materi sulit langsung bersama mentor.",
    imageUrl: "",
  },
];

function isValidLandingImageUrl(url: string): boolean {
  if (!url) return true;
  return (
    url.startsWith("/") ||
    url.startsWith("https://") ||
    url.startsWith("http://")
  );
}

export async function getLandingHowItWorksConfig(): Promise<LandingHowItWorksConfigData> {
  try {
    const latestLog = await prisma.auditLog.findFirst({
      where: {
        action: "LANDING_HOW_IT_WORKS_UPDATED",
        targetType: "LandingHowItWorks",
      },
      orderBy: { createdAt: "desc" },
      select: { meta: true },
    });

    const meta = latestLog?.meta as {
      heading?: unknown;
      steps?: unknown;
      isReset?: unknown;
    } | null;

    if (!meta || meta.isReset === true || !Array.isArray(meta.steps)) {
      return {
        heading: DEFAULT_HOW_IT_WORKS_HEADING,
        steps: DEFAULT_HOW_IT_WORKS_STEPS,
        isCustom: false,
      };
    }

    const cleanHeading =
      typeof meta.heading === "string" && meta.heading.trim()
        ? meta.heading.trim().slice(0, 90)
        : DEFAULT_HOW_IT_WORKS_HEADING;

    const cleanSteps: LandingHowItWorksStep[] = meta.steps
      .slice(0, 8)
      .map((raw, idx) => {
        const item = (raw ?? {}) as Record<string, unknown>;
        const rawImg =
          typeof item.imageUrl === "string" ? item.imageUrl.trim() : "";
        return {
          id:
            typeof item.id === "string" && item.id.trim()
              ? item.id.trim()
              : `step-${idx + 1}`,
          title:
            typeof item.title === "string" && item.title.trim()
              ? item.title.trim().slice(0, 80)
              : `Langkah ${idx + 1}`,
          description:
            typeof item.description === "string" && item.description.trim()
              ? item.description.trim().slice(0, 220)
              : "",
          imageUrl: isValidLandingImageUrl(rawImg) ? rawImg : "",
        };
      })
      .filter((s) => s.title.length > 0);

    if (cleanSteps.length === 0) {
      return {
        heading: DEFAULT_HOW_IT_WORKS_HEADING,
        steps: DEFAULT_HOW_IT_WORKS_STEPS,
        isCustom: false,
      };
    }

    return {
      heading: cleanHeading,
      steps: cleanSteps,
      isCustom: true,
    };
  } catch {
    return {
      heading: DEFAULT_HOW_IT_WORKS_HEADING,
      steps: DEFAULT_HOW_IT_WORKS_STEPS,
      isCustom: false,
    };
  }
}

export async function saveLandingHowItWorksAction(input: {
  heading?: string;
  steps: LandingHowItWorksStep[];
}): Promise<LandingHowItWorksActionResult> {
  try {
    const admin = await requireAdminUser();

    if (!Array.isArray(input.steps) || input.steps.length < 2) {
      return {
        ok: false,
        error: "Minimal harus terdapat 2 langkah pada Cara Kerja.",
      };
    }

    if (input.steps.length > 8) {
      return {
        ok: false,
        error: "Maksimal 8 langkah agar tampilan tetap proporsional.",
      };
    }

    const cleanHeading =
      typeof input.heading === "string" && input.heading.trim()
        ? input.heading.trim().slice(0, 90)
        : DEFAULT_HOW_IT_WORKS_HEADING;

    const cleanSteps: LandingHowItWorksStep[] = [];
    for (let i = 0; i < input.steps.length; i++) {
      const s = input.steps[i];
      const title = (s?.title ?? "").trim().slice(0, 80);
      const description = (s?.description ?? "").trim().slice(0, 220);
      const imageUrl = (s?.imageUrl ?? "").trim();

      if (!title) {
        return {
          ok: false,
          error: `Judul pada Step ${i + 1} wajib diisi.`,
        };
      }
      if (!isValidLandingImageUrl(imageUrl)) {
        return {
          ok: false,
          error: `Format URL gambar pada Step ${i + 1} tidak valid.`,
        };
      }

      cleanSteps.push({
        id: s?.id?.trim() || `step-${i + 1}`,
        title,
        description,
        imageUrl,
      });
    }

    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: "LANDING_HOW_IT_WORKS_UPDATED",
        targetType: "LandingHowItWorks",
        targetId: "landing-how-it-works",
        meta: {
          heading: cleanHeading,
          steps: cleanSteps,
          isReset: false,
        },
      },
    });

    revalidatePath("/");
    revalidatePath("/dashboard/landing/cara-kerja");

    return {
      ok: true,
      data: {
        heading: cleanHeading,
        steps: cleanSteps,
        isCustom: true,
      },
      message: "Section Cara Kerja berhasil disimpan dan diterapkan.",
    };
  } catch {
    return {
      ok: false,
      error: "Gagal menyimpan pengaturan Cara Kerja ke database.",
    };
  }
}

export async function resetLandingHowItWorksAction(): Promise<LandingHowItWorksActionResult> {
  try {
    const admin = await requireAdminUser();

    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: "LANDING_HOW_IT_WORKS_UPDATED",
        targetType: "LandingHowItWorks",
        targetId: "landing-how-it-works",
        meta: {
          heading: DEFAULT_HOW_IT_WORKS_HEADING,
          steps: DEFAULT_HOW_IT_WORKS_STEPS,
          isReset: true,
        },
      },
    });

    revalidatePath("/");
    revalidatePath("/dashboard/landing/cara-kerja");

    return {
      ok: true,
      data: {
        heading: DEFAULT_HOW_IT_WORKS_HEADING,
        steps: DEFAULT_HOW_IT_WORKS_STEPS,
        isCustom: false,
      },
      message: "Cara Kerja dikembalikan ke pengaturan bawaan.",
    };
  } catch {
    return {
      ok: false,
      error: "Gagal mengembalikan pengaturan bawaan Cara Kerja.",
    };
  }
}

// =====================================================================
//  PENGATURAN SECTION "FAQ" (PERTANYAAN UMUM & BANTUAN)
// =====================================================================

export type LandingFaqItem = {
  id: string;
  question: string;
  answer: string;
};

export type LandingFaqConfigData = {
  heading: string;
  subtitle: string;
  items: LandingFaqItem[];
  isCustom: boolean;
};

export type LandingFaqActionResult = {
  ok: boolean;
  data?: LandingFaqConfigData;
  message?: string;
  error?: string;
};

const DEFAULT_FAQ_HEADING = "Pertanyaan Umum (FAQ)";
const DEFAULT_FAQ_SUBTITLE =
  "Temukan jawaban cepat seputar pendaftaran akun, simulasi CAT, metode pembayaran, hingga akses paket belajar Pro.";

const DEFAULT_FAQ_ITEMS: LandingFaqItem[] = [
  {
    id: "faq-1",
    question: "Apakah saya bisa mencoba materi dan simulasi tryout secara gratis?",
    answer:
      "Bisa. Setiap peserta yang mendaftar akun langsung mendapatkan akses gratis ke bab pembuka pada modul materi PDF serta percobaan simulasi ujian CAT.",
  },
  {
    id: "faq-2",
    question: "Bagaimana cara melakukan pembayaran untuk upgrade Paket Pro?",
    answer:
      "Kamu cukup memilih paket di menu Billing & Paket, lalu melakukan pembayaran melalui QRIS atau transfer rekening resmi sesuai nominal tertera dan mengunggah bukti bayar.",
  },
  {
    id: "faq-3",
    question: "Berapa lama proses verifikasi pesanan Paket Pro oleh Admin?",
    answer:
      "Setelah bukti pembayaran diunggah, tim Admin akan segera memverifikasi pesananmu. Begitu disetujui, seluruh modul PDF, bank soal CAT, serta invoice resmi ber-QR langsung aktif.",
  },
  {
    id: "faq-4",
    question: "Apakah modul dan ruang simulasi CAT bisa dibuka lewat HP?",
    answer:
      "Ya, seluruh tampilan modul PDF, ruang ujian CAT ber-timer, pembahasan skor, hingga ruang konsultasi chat mentor dirancang responsif untuk HP, tablet, maupun laptop.",
  },
];

export async function getLandingFaqConfig(): Promise<LandingFaqConfigData> {
  try {
    const latestLog = await prisma.auditLog.findFirst({
      where: {
        action: "LANDING_FAQ_UPDATED",
        targetType: "LandingFaq",
      },
      orderBy: { createdAt: "desc" },
      select: { meta: true },
    });

    const meta = latestLog?.meta as {
      heading?: unknown;
      subtitle?: unknown;
      items?: unknown;
      isReset?: unknown;
    } | null;

    if (!meta || meta.isReset === true || !Array.isArray(meta.items)) {
      return {
        heading: DEFAULT_FAQ_HEADING,
        subtitle: DEFAULT_FAQ_SUBTITLE,
        items: DEFAULT_FAQ_ITEMS,
        isCustom: false,
      };
    }

    const cleanHeading =
      typeof meta.heading === "string" && meta.heading.trim()
        ? meta.heading.trim().slice(0, 90)
        : DEFAULT_FAQ_HEADING;

    const cleanSubtitle =
      typeof meta.subtitle === "string" && meta.subtitle.trim()
        ? meta.subtitle.trim().slice(0, 240)
        : DEFAULT_FAQ_SUBTITLE;

    const cleanItems: LandingFaqItem[] = meta.items
      .slice(0, 12)
      .map((raw, idx) => {
        const obj = (raw ?? {}) as Record<string, unknown>;
        return {
          id:
            typeof obj.id === "string" && obj.id.trim()
              ? obj.id.trim()
              : `faq-${idx + 1}`,
          question:
            typeof obj.question === "string"
              ? obj.question.trim().slice(0, 180)
              : "",
          answer:
            typeof obj.answer === "string"
              ? obj.answer.trim().slice(0, 600)
              : "",
        };
      })
      .filter((it) => it.question.length > 0 && it.answer.length > 0);

    if (cleanItems.length === 0) {
      return {
        heading: DEFAULT_FAQ_HEADING,
        subtitle: DEFAULT_FAQ_SUBTITLE,
        items: DEFAULT_FAQ_ITEMS,
        isCustom: false,
      };
    }

    return {
      heading: cleanHeading,
      subtitle: cleanSubtitle,
      items: cleanItems,
      isCustom: true,
    };
  } catch {
    return {
      heading: DEFAULT_FAQ_HEADING,
      subtitle: DEFAULT_FAQ_SUBTITLE,
      items: DEFAULT_FAQ_ITEMS,
      isCustom: false,
    };
  }
}

export async function saveLandingFaqAction(input: {
  heading?: string;
  subtitle?: string;
  items: LandingFaqItem[];
}): Promise<LandingFaqActionResult> {
  try {
    const admin = await requireAdminUser();

    if (!Array.isArray(input.items) || input.items.length < 1) {
      return {
        ok: false,
        error: "Minimal harus terdapat 1 pertanyaan pada FAQ.",
      };
    }

    if (input.items.length > 12) {
      return {
        ok: false,
        error: "Maksimal 12 pertanyaan agar halaman tetap ringkas.",
      };
    }

    const cleanHeading =
      typeof input.heading === "string" && input.heading.trim()
        ? input.heading.trim().slice(0, 90)
        : DEFAULT_FAQ_HEADING;

    const cleanSubtitle =
      typeof input.subtitle === "string" && input.subtitle.trim()
        ? input.subtitle.trim().slice(0, 240)
        : DEFAULT_FAQ_SUBTITLE;

    const cleanItems: LandingFaqItem[] = [];
    for (let i = 0; i < input.items.length; i++) {
      const it = input.items[i];
      const question = (it?.question ?? "").trim().slice(0, 180);
      const answer = (it?.answer ?? "").trim().slice(0, 600);

      if (!question) {
        return {
          ok: false,
          error: `Pertanyaan ke-${i + 1} wajib diisi.`,
        };
      }
      if (!answer) {
        return {
          ok: false,
          error: `Jawaban pada pertanyaan ke-${i + 1} wajib diisi.`,
        };
      }

      cleanItems.push({
        id: it?.id?.trim() || `faq-${i + 1}`,
        question,
        answer,
      });
    }

    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: "LANDING_FAQ_UPDATED",
        targetType: "LandingFaq",
        targetId: "landing-faq",
        meta: {
          heading: cleanHeading,
          subtitle: cleanSubtitle,
          items: cleanItems,
          isReset: false,
        },
      },
    });

    revalidatePath("/");
    revalidatePath("/dashboard/landing/faq");

    return {
      ok: true,
      data: {
        heading: cleanHeading,
        subtitle: cleanSubtitle,
        items: cleanItems,
        isCustom: true,
      },
      message: "Section FAQ berhasil disimpan dan diterapkan di halaman depan.",
    };
  } catch {
    return {
      ok: false,
      error: "Gagal menyimpan pengaturan FAQ ke database.",
    };
  }
}

export async function resetLandingFaqAction(): Promise<LandingFaqActionResult> {
  try {
    const admin = await requireAdminUser();

    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: "LANDING_FAQ_UPDATED",
        targetType: "LandingFaq",
        targetId: "landing-faq",
        meta: {
          heading: DEFAULT_FAQ_HEADING,
          subtitle: DEFAULT_FAQ_SUBTITLE,
          items: DEFAULT_FAQ_ITEMS,
          isReset: true,
        },
      },
    });

    revalidatePath("/");
    revalidatePath("/dashboard/landing/faq");

    return {
      ok: true,
      data: {
        heading: DEFAULT_FAQ_HEADING,
        subtitle: DEFAULT_FAQ_SUBTITLE,
        items: DEFAULT_FAQ_ITEMS,
        isCustom: false,
      },
      message: "Section FAQ dikembalikan ke daftar pertanyaan bawaan.",
    };
  } catch {
    return {
      ok: false,
      error: "Gagal mengembalikan FAQ bawaan.",
    };
  }
}

/* ============================================================================
 * LANDING GALLERY (GALERI ABDI INSTITUTE)
 * ============================================================================ */

export interface LandingGalleryPhoto {
  id: string;
  imageUrl: string;
}

export interface LandingGalleryConfigData {
  heading: string;
  description: string;
  photos: LandingGalleryPhoto[];
  isCustom: boolean;
}

export type LandingGalleryActionResult =
  | { ok: true; data: LandingGalleryConfigData; message: string }
  | { ok: false; error: string };

const DEFAULT_GALLERY_HEADING = "Galeri ABDI Institute";
const DEFAULT_GALLERY_DESCRIPTION =
  "Dokumentasi aktivitas belajar tatap muka, simulasi intensif, dan kebersamaan para peserta bersama mentor dalam mempersiapkan diri menghadapi seleksi.";

export async function getLandingGalleryConfig(): Promise<LandingGalleryConfigData> {
  try {
    const latestLog = await prisma.auditLog.findFirst({
      where: {
        action: "LANDING_GALLERY_UPDATED",
        targetType: "LandingGallery",
      },
      orderBy: { createdAt: "desc" },
      select: { meta: true },
    });

    const meta = latestLog?.meta as {
      heading?: unknown;
      description?: unknown;
      photos?: unknown;
      isReset?: unknown;
    } | null;

    if (!meta || meta.isReset === true) {
      return {
        heading: DEFAULT_GALLERY_HEADING,
        description: DEFAULT_GALLERY_DESCRIPTION,
        photos: [],
        isCustom: false,
      };
    }

    const cleanHeading =
      typeof meta.heading === "string" && meta.heading.trim()
        ? meta.heading.trim().slice(0, 90)
        : DEFAULT_GALLERY_HEADING;

    const cleanDescription =
      typeof meta.description === "string" && meta.description.trim()
        ? meta.description.trim().slice(0, 320)
        : DEFAULT_GALLERY_DESCRIPTION;

    const rawPhotos = Array.isArray(meta.photos) ? meta.photos : [];
    const cleanPhotos: LandingGalleryPhoto[] = rawPhotos
      .slice(0, 24)
      .map((raw, idx) => {
        const item = (raw ?? {}) as Record<string, unknown>;
        const rawImg =
          typeof item.imageUrl === "string" ? item.imageUrl.trim() : "";
        if (!rawImg || !isValidLandingImageUrl(rawImg)) return null;
        return {
          id:
            typeof item.id === "string" && item.id.trim()
              ? item.id.trim()
              : `gallery-${idx + 1}`,
          imageUrl: rawImg,
        };
      })
      .filter((p): p is LandingGalleryPhoto => p !== null);

    return {
      heading: cleanHeading,
      description: cleanDescription,
      photos: cleanPhotos,
      isCustom: true,
    };
  } catch {
    return {
      heading: DEFAULT_GALLERY_HEADING,
      description: DEFAULT_GALLERY_DESCRIPTION,
      photos: [],
      isCustom: false,
    };
  }
}

export async function saveLandingGalleryAction(input: {
  heading: string;
  description: string;
  photos: LandingGalleryPhoto[];
}): Promise<LandingGalleryActionResult> {
  try {
    const admin = await requireAdminUser();

    const cleanHeading = (input.heading ?? "").trim().slice(0, 90);
    if (!cleanHeading) {
      return {
        ok: false,
        error: "Judul section Galeri wajib diisi.",
      };
    }

    const cleanDescription = (input.description ?? "").trim().slice(0, 320);
    if (!cleanDescription) {
      return {
        ok: false,
        error: "Deskripsi singkat Galeri wajib diisi.",
      };
    }

    if (!Array.isArray(input.photos) || input.photos.length > 24) {
      return {
        ok: false,
        error: "Maksimal 24 foto dapat ditampilkan pada Galeri.",
      };
    }

    const cleanPhotos: LandingGalleryPhoto[] = [];
    for (let i = 0; i < input.photos.length; i++) {
      const raw = input.photos[i];
      const imageUrl = (raw?.imageUrl ?? "").trim();
      if (!imageUrl) continue;

      if (!isValidLandingImageUrl(imageUrl)) {
        return {
          ok: false,
          error: `URL foto ke-${i + 1} tidak valid. Gunakan unggahan langsung atau tautan https://.`,
        };
      }

      cleanPhotos.push({
        id: (raw?.id ?? "").trim() || `gallery-${Date.now()}-${i + 1}`,
        imageUrl,
      });
    }

    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: "LANDING_GALLERY_UPDATED",
        targetType: "LandingGallery",
        targetId: "landing-gallery",
        meta: {
          heading: cleanHeading,
          description: cleanDescription,
          photos: cleanPhotos,
          isReset: false,
        },
      },
    });

    revalidatePath("/");
    revalidatePath("/dashboard/landing/galeri");

    return {
      ok: true,
      data: {
        heading: cleanHeading,
        description: cleanDescription,
        photos: cleanPhotos,
        isCustom: true,
      },
      message: "Galeri ABDI Institute berhasil disimpan dan diterbitkan di halaman depan.",
    };
  } catch {
    return {
      ok: false,
      error: "Gagal menyimpan pengaturan Galeri ke database.",
    };
  }
}

export async function resetLandingGalleryAction(): Promise<LandingGalleryActionResult> {
  try {
    const admin = await requireAdminUser();

    await prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: "LANDING_GALLERY_UPDATED",
        targetType: "LandingGallery",
        targetId: "landing-gallery",
        meta: {
          heading: DEFAULT_GALLERY_HEADING,
          description: DEFAULT_GALLERY_DESCRIPTION,
          photos: [],
          isReset: true,
        },
      },
    });

    revalidatePath("/");
    revalidatePath("/dashboard/landing/galeri");

    return {
      ok: true,
      data: {
        heading: DEFAULT_GALLERY_HEADING,
        description: DEFAULT_GALLERY_DESCRIPTION,
        photos: [],
        isCustom: false,
      },
      message: "Galeri dikembalikan ke pengaturan awal.",
    };
  } catch {
    return {
      ok: false,
      error: "Gagal mengembalikan pengaturan awal Galeri.",
    };
  }
}
