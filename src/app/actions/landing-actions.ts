"use server";

import { revalidatePath } from "next/cache";
import { requireAdminUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";
import {
  deleteFileFromStorage,
  deleteFilesFromStorage,
} from "@/lib/storage";
import {
  DEFAULT_ANNOUNCEMENT_TEXT,
  DEFAULT_HERO_TEXT,
  isCustomHeroTextConfig,
  sanitizeHeroLine1,
  type LandingHeroTextConfig,
} from "@/lib/landing-defaults";

/* ============================================================================
 * REPOSITORY INTERNAL TABEL `landing_configs` (UPSERT O(1) + MIGRASI OTOMATIS)
 * ============================================================================ */

type LandingSectionKey = "hero" | "how_it_works" | "gallery" | "faq";

type LegacyAuditSpec = {
  targetType: "LandingHero" | "LandingHowItWorks" | "LandingGallery" | "LandingFaq";
  actions: string[];
};

const LEGACY_AUDIT_MAP: Record<LandingSectionKey, LegacyAuditSpec> = {
  hero: {
    targetType: "LandingHero",
    actions: ["LANDING_SETTINGS_UPDATED", "LANDING_HERO_IMAGE_SET"],
  },
  how_it_works: {
    targetType: "LandingHowItWorks",
    actions: ["LANDING_HOW_IT_WORKS_UPDATED"],
  },
  gallery: {
    targetType: "LandingGallery",
    actions: ["LANDING_GALLERY_UPDATED"],
  },
  faq: {
    targetType: "LandingFaq",
    actions: ["LANDING_FAQ_UPDATED"],
  },
};

type LandingConfigDelegate = {
  findUnique: (args: {
    where: { key: string };
    select?: { data?: boolean };
  }) => Promise<{ data: unknown } | null>;
  upsert: (args: {
    where: { key: string };
    create: { key: string; data: Record<string, unknown>; updatedById?: string | null };
    update: { data: Record<string, unknown>; updatedById?: string | null };
  }) => Promise<unknown>;
  deleteMany: (args: { where: { key: string } }) => Promise<unknown>;
};

function getLandingConfigDelegate(): LandingConfigDelegate | null {
  const client = prisma as unknown as {
    landingConfig?: LandingConfigDelegate;
  };
  return client.landingConfig ?? null;
}

/**
 * Membaca data aktif 1 baris dari `landing_configs` berdasarkan Primary Key.
 * Bila tabel `landing_configs` masih kosong namun terdapat data lama di `audit_logs`,
 * otomatis memigrasikan 1 data terbaru ke `landing_configs` lalu membersihkan `audit_logs`.
 */
async function readLandingSectionData(
  key: LandingSectionKey,
): Promise<Record<string, unknown> | null> {
  const delegate = getLandingConfigDelegate();
  const legacySpec = LEGACY_AUDIT_MAP[key];

  if (delegate) {
    try {
      const row = await delegate.findUnique({
        where: { key },
        select: { data: true },
      });

      if (row && row.data && typeof row.data === "object") {
        return row.data as Record<string, unknown>;
      }

      // Cek apakah ada data lama di audit_logs yang perlu dimigrasikan satu kali
      const latestLegacy = await prisma.auditLog.findFirst({
        where: {
          action: { in: legacySpec.actions },
          targetType: legacySpec.targetType,
        },
        orderBy: { createdAt: "desc" },
        select: { meta: true, actorId: true },
      });

      if (!latestLegacy) {
        return null;
      }

      const legacyMeta = (latestLegacy.meta ?? null) as Record<
        string,
        unknown
      > | null;

      if (legacyMeta && legacyMeta.isReset !== true) {
        await delegate.upsert({
          where: { key },
          create: {
            key,
            data: legacyMeta,
            updatedById: latestLegacy.actorId ?? null,
          },
          update: {
            data: legacyMeta,
            updatedById: latestLegacy.actorId ?? null,
          },
        });
      }

      // Bersihkan seluruh entri landing lama dari audit_logs agar database hemat
      await prisma.auditLog
        .deleteMany({
          where: { targetType: legacySpec.targetType },
        })
        .catch(() => null);

      return legacyMeta && legacyMeta.isReset !== true ? legacyMeta : null;
    } catch {
      // Fallback baca sementara jika `prisma db push` belum dijalankan
    }
  }

  // Fallback baca ke audit_logs hanya bila tabel/client `landing_configs` belum disinkronkan
  const fallbackLegacy = await prisma.auditLog.findFirst({
    where: {
      action: { in: legacySpec.actions },
      targetType: legacySpec.targetType,
    },
    orderBy: { createdAt: "desc" },
    select: { meta: true },
  });

  const meta = (fallbackLegacy?.meta ?? null) as Record<string, unknown> | null;
  if (!meta || meta.isReset === true) return null;
  return meta;
}

/**
 * Menimpa (upsert) tepat 1 baris pada `landing_configs` serta membersihkan sisa log lama.
 */
async function upsertLandingSectionData(
  key: LandingSectionKey,
  data: Record<string, unknown>,
  actorId: string,
): Promise<void> {
  const delegate = getLandingConfigDelegate();
  if (!delegate) {
    throw new Error("PRISMA_CLIENT_NOT_GENERATED");
  }

  await delegate.upsert({
    where: { key },
    create: {
      key,
      data,
      updatedById: actorId,
    },
    update: {
      data,
      updatedById: actorId,
    },
  });

  const legacySpec = LEGACY_AUDIT_MAP[key];
  await prisma.auditLog
    .deleteMany({
      where: { targetType: legacySpec.targetType },
    })
    .catch(() => null);
}

/**
 * Menghapus baris kustom pada `landing_configs` saat Admin melakukan Reset ke bawaan (0 baris dipakai).
 */
async function deleteLandingSectionData(key: LandingSectionKey): Promise<void> {
  const delegate = getLandingConfigDelegate();
  if (!delegate) {
    throw new Error("PRISMA_CLIENT_NOT_GENERATED");
  }

  await delegate.deleteMany({
    where: { key },
  });

  const legacySpec = LEGACY_AUDIT_MAP[key];
  await prisma.auditLog
    .deleteMany({
      where: { targetType: legacySpec.targetType },
    })
    .catch(() => null);
}

function formatLandingDbError(err: unknown, fallbackMsg: string): string {
  if (
    err instanceof Error &&
    (err.message === "PRISMA_CLIENT_NOT_GENERATED" ||
      err.message.includes("landing_configs") ||
      err.message.includes("does not exist"))
  ) {
    return "Tabel landing_configs belum aktif. Jalankan `npx prisma db push && npx prisma generate` lalu restart dev server.";
  }
  return fallbackMsg;
}

function isValidLandingImageUrl(url: string): boolean {
  if (!url) return true;
  return (
    url.startsWith("/") ||
    url.startsWith("https://") ||
    url.startsWith("http://")
  );
}

function sanitizePositiveIntOrNull(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.min(9_999_999, Math.round(num));
}

/* ============================================================================
 * 1. PENGATURAN HERO, BILAH NOTIFIKASI & OVERRIDE STATISTIK ("hero")
 * ============================================================================ */

const LEGACY_DUMMY_HERO_IMAGE = "/images/hero-mentor.jpg";

export type { LandingHeroTextConfig };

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
  heroText?: LandingHeroTextConfig;
  statsOverride?: LandingStatsOverride;
  message?: string;
  error?: string;
};

export type LandingHeroConfigData = {
  imageUrl: string;
  announcementText: string;
  heroText: LandingHeroTextConfig;
  statsOverride: LandingStatsOverride;
  isCustomImage: boolean;
  isCustomAnnouncement: boolean;
  isCustomHeroText: boolean;
};

function parseHeroTextConfig(raw: unknown): LandingHeroTextConfig {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_HERO_TEXT };
  }
  const obj = raw as Record<string, unknown>;
  const line1 =
    typeof obj.line1 === "string"
      ? sanitizeHeroLine1(obj.line1).slice(0, 40) || DEFAULT_HERO_TEXT.line1
      : DEFAULT_HERO_TEXT.line1;

  const hasPrefix = typeof obj.line2Prefix === "string";
  const hasHighlight = typeof obj.line2Highlight === "string";
  let line2Prefix = hasPrefix
    ? (obj.line2Prefix as string).trim().slice(0, 40)
    : DEFAULT_HERO_TEXT.line2Prefix;
  let line2Highlight = hasHighlight
    ? (obj.line2Highlight as string).trim().slice(0, 40)
    : DEFAULT_HERO_TEXT.line2Highlight;

  if (!line2Prefix && !line2Highlight) {
    line2Prefix = DEFAULT_HERO_TEXT.line2Prefix;
    line2Highlight = DEFAULT_HERO_TEXT.line2Highlight;
  }

  const line3 =
    typeof obj.line3 === "string"
      ? obj.line3.trim().slice(0, 50) || DEFAULT_HERO_TEXT.line3
      : DEFAULT_HERO_TEXT.line3;

  const subtitle =
    typeof obj.subtitle === "string"
      ? obj.subtitle.trim().slice(0, 280) || DEFAULT_HERO_TEXT.subtitle
      : DEFAULT_HERO_TEXT.subtitle;

  return { line1, line2Prefix, line2Highlight, line3, subtitle };
}

export async function getLandingHeroConfig(): Promise<LandingHeroConfigData> {
  try {
    const meta = await readLandingSectionData("hero");

    const rawSavedUrl =
      typeof meta?.imageUrl === "string" ? meta.imageUrl.trim() : "";
    const savedUrl =
      rawSavedUrl === LEGACY_DUMMY_HERO_IMAGE ? "" : rawSavedUrl;
    const savedAnnouncement =
      typeof meta?.announcementText === "string"
        ? meta.announcementText.trim()
        : "";
    const heroText = parseHeroTextConfig(meta?.heroText);
    const rawStats =
      meta?.statsOverride && typeof meta.statsOverride === "object"
        ? (meta.statsOverride as Record<string, unknown>)
        : null;

    const statsOverride: LandingStatsOverride = {
      modulesCount: sanitizePositiveIntOrNull(rawStats?.modulesCount),
      tryoutsCount: sanitizePositiveIntOrNull(rawStats?.tryoutsCount),
      questionsCount: sanitizePositiveIntOrNull(rawStats?.questionsCount),
      participantsCount: sanitizePositiveIntOrNull(rawStats?.participantsCount),
    };

    return {
      imageUrl: savedUrl,
      announcementText: savedAnnouncement || DEFAULT_ANNOUNCEMENT_TEXT,
      heroText,
      statsOverride,
      isCustomImage: Boolean(savedUrl),
      isCustomAnnouncement:
        Boolean(savedAnnouncement) &&
        savedAnnouncement !== DEFAULT_ANNOUNCEMENT_TEXT,
      isCustomHeroText: isCustomHeroTextConfig(heroText),
    };
  } catch {
    return {
      imageUrl: "",
      announcementText: DEFAULT_ANNOUNCEMENT_TEXT,
      heroText: { ...DEFAULT_HERO_TEXT },
      statsOverride: {},
      isCustomImage: false,
      isCustomAnnouncement: false,
      isCustomHeroText: false,
    };
  }
}

export async function getLandingHeroImageUrl(): Promise<string> {
  const cfg = await getLandingHeroConfig();
  return cfg.imageUrl;
}

export async function saveLandingHeroImageAction(input: {
  imageUrl: string;
  announcementText?: string;
  heroText?: Partial<LandingHeroTextConfig>;
  statsOverride?: LandingStatsOverride;
}): Promise<LandingHeroImageActionResult> {
  try {
    const admin = await requireAdminUser();
    const cleanUrl = input.imageUrl.trim();

    if (cleanUrl.length > 0 && !isValidLandingImageUrl(cleanUrl)) {
      return {
        ok: false,
        error:
          "Format URL gambar tidak valid. Gunakan unggahan file, URL https://, atau kosongkan untuk warna biru polos.",
      };
    }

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

    const nextHeroText = input.heroText
      ? parseHeroTextConfig({ ...current.heroText, ...input.heroText })
      : current.heroText;

    await upsertLandingSectionData(
      "hero",
      {
        imageUrl: cleanUrl,
        announcementText: nextAnnouncement,
        heroText: nextHeroText,
        statsOverride: nextStatsOverride,
      },
      admin.id,
    );

    if (current.imageUrl && current.imageUrl !== cleanUrl) {
      await deleteFileFromStorage(current.imageUrl);
    }

    revalidatePath("/");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/landing");

    return {
      ok: true,
      imageUrl: cleanUrl,
      announcementText: nextAnnouncement,
      heroText: nextHeroText,
      statsOverride: nextStatsOverride,
      message: "Pengaturan Landing Page berhasil diperbarui.",
    };
  } catch (err) {
    return {
      ok: false,
      error: formatLandingDbError(
        err,
        "Gagal menyimpan pengaturan Landing Page ke database.",
      ),
    };
  }
}

export async function resetLandingHeroImageAction(): Promise<LandingHeroImageActionResult> {
  try {
    await requireAdminUser();
    const current = await getLandingHeroConfig();
    await deleteLandingSectionData("hero");

    if (current.imageUrl) {
      await deleteFileFromStorage(current.imageUrl);
    }

    revalidatePath("/");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/landing");

    return {
      ok: true,
      imageUrl: "",
      announcementText: DEFAULT_ANNOUNCEMENT_TEXT,
      heroText: { ...DEFAULT_HERO_TEXT },
      statsOverride: {
        modulesCount: null,
        tryoutsCount: null,
        questionsCount: null,
        participantsCount: null,
      },
      message: "Pengaturan Hero dikembalikan ke bawaan.",
    };
  } catch (err) {
    return {
      ok: false,
      error: formatLandingDbError(
        err,
        "Gagal mengembalikan pengaturan Hero ke bawaan.",
      ),
    };
  }
}

/* ============================================================================
 * 2. PENGATURAN SECTION "CARA KERJA" ("how_it_works")
 * ============================================================================ */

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
      "Baca bab awal modul dan kerjakan simulasi tryout gratis untuk mengukur kesiapan awalmu.",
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

export async function getLandingHowItWorksConfig(): Promise<LandingHowItWorksConfigData> {
  try {
    const meta = await readLandingSectionData("how_it_works");

    if (!meta || !Array.isArray(meta.steps)) {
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

    const previous = await getLandingHowItWorksConfig();

    await upsertLandingSectionData(
      "how_it_works",
      {
        heading: cleanHeading,
        steps: cleanSteps,
      },
      admin.id,
    );

    const nextStepUrls = new Set(
      cleanSteps.map((s) => s.imageUrl).filter(Boolean),
    );
    const removedStepUrls = previous.steps
      .map((s) => s.imageUrl)
      .filter((u) => Boolean(u) && !nextStepUrls.has(u));
    if (removedStepUrls.length > 0) {
      await deleteFilesFromStorage(removedStepUrls);
    }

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
  } catch (err) {
    return {
      ok: false,
      error: formatLandingDbError(
        err,
        "Gagal menyimpan pengaturan Cara Kerja ke database.",
      ),
    };
  }
}

export async function resetLandingHowItWorksAction(): Promise<LandingHowItWorksActionResult> {
  try {
    await requireAdminUser();
    const previous = await getLandingHowItWorksConfig();
    await deleteLandingSectionData("how_it_works");

    await deleteFilesFromStorage(previous.steps.map((s) => s.imageUrl));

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
  } catch (err) {
    return {
      ok: false,
      error: formatLandingDbError(
        err,
        "Gagal mengembalikan pengaturan bawaan Cara Kerja.",
      ),
    };
  }
}

/* ============================================================================
 * 3. PENGATURAN SECTION "FAQ" ("faq")
 * ============================================================================ */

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
      "Setelah bukti pembayaran diunggah, tim Admin akan segera memverifikasi pesananmu. Begitu disetujui, seluruh modul, bank soal CAT, serta invoice resmi ber-QR langsung aktif.",
  },
  {
    id: "faq-4",
    question: "Apakah modul dan ruang simulasi CAT bisa dibuka lewat HP?",
    answer:
      "Ya, seluruh tampilan modul, ruang ujian CAT ber-timer, pembahasan skor, hingga ruang konsultasi chat mentor dirancang responsif untuk HP, tablet, maupun laptop.",
  },
];

export async function getLandingFaqConfig(): Promise<LandingFaqConfigData> {
  try {
    const meta = await readLandingSectionData("faq");

    if (!meta || !Array.isArray(meta.items)) {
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

    await upsertLandingSectionData(
      "faq",
      {
        heading: cleanHeading,
        subtitle: cleanSubtitle,
        items: cleanItems,
      },
      admin.id,
    );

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
  } catch (err) {
    return {
      ok: false,
      error: formatLandingDbError(
        err,
        "Gagal menyimpan pengaturan FAQ ke database.",
      ),
    };
  }
}

export async function resetLandingFaqAction(): Promise<LandingFaqActionResult> {
  try {
    await requireAdminUser();
    await deleteLandingSectionData("faq");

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
  } catch (err) {
    return {
      ok: false,
      error: formatLandingDbError(err, "Gagal mengembalikan FAQ bawaan."),
    };
  }
}

/* ============================================================================
 * 4. PENGATURAN SECTION "GALERI ABDI INSTITUTE" ("gallery")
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
    const meta = await readLandingSectionData("gallery");

    if (!meta) {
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

    const previous = await getLandingGalleryConfig();

    await upsertLandingSectionData(
      "gallery",
      {
        heading: cleanHeading,
        description: cleanDescription,
        photos: cleanPhotos,
      },
      admin.id,
    );

    const nextPhotoUrls = new Set(
      cleanPhotos.map((p) => p.imageUrl).filter(Boolean),
    );
    const removedPhotoUrls = previous.photos
      .map((p) => p.imageUrl)
      .filter((u) => Boolean(u) && !nextPhotoUrls.has(u));
    if (removedPhotoUrls.length > 0) {
      await deleteFilesFromStorage(removedPhotoUrls);
    }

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
      message:
        "Galeri ABDI Institute berhasil disimpan dan diterbitkan di halaman depan.",
    };
  } catch (err) {
    return {
      ok: false,
      error: formatLandingDbError(
        err,
        "Gagal menyimpan pengaturan Galeri ke database.",
      ),
    };
  }
}

export async function resetLandingGalleryAction(): Promise<LandingGalleryActionResult> {
  try {
    await requireAdminUser();
    const previous = await getLandingGalleryConfig();
    await deleteLandingSectionData("gallery");

    await deleteFilesFromStorage(previous.photos.map((p) => p.imageUrl));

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
  } catch (err) {
    return {
      ok: false,
      error: formatLandingDbError(
        err,
        "Gagal mengembalikan pengaturan awal Galeri.",
      ),
    };
  }
}
