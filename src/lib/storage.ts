import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const DEFAULT_SUPABASE_URL = "https://ogmnxetftuzfbzfhbbhf.supabase.co";
const BUCKET_NAME = "tryout-files";

export class StorageValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageValidationError";
  }
}

export interface UploadResult {
  url: string;
  storage: "supabase" | "local";
  fileName: string;
}

type DetectedSignature = {
  mime: string;
  ext: string;
  kind: "image" | "pdf";
};

/**
 * Verifikasi magic bytes (header biner asli) untuk mencegah MIME/extension spoofing
 * seperti file .html / .svg / .js yang disamarkan sebagai image/png.
 */
export function detectVerifiedFileSignature(
  buffer: Buffer,
): DetectedSignature | null {
  // JPEG: FF D8 FF
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { mime: "image/jpeg", ext: ".jpg", kind: "image" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: "image/png", ext: ".png", kind: "image" };
  }

  // GIF87a / GIF89a: 47 49 46 38 (37|39) 61
  if (
    buffer.length >= 6 &&
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38 &&
    (buffer[4] === 0x37 || buffer[4] === 0x39) &&
    buffer[5] === 0x61
  ) {
    return { mime: "image/gif", ext: ".gif", kind: "image" };
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mime: "image/webp", ext: ".webp", kind: "image" };
  }

  // PDF: "%PDF-"
  if (
    buffer.length >= 5 &&
    buffer.subarray(0, 5).toString("ascii") === "%PDF-"
  ) {
    return { mime: "application/pdf", ext: ".pdf", kind: "pdf" };
  }

  return null;
}

function sanitizeFileStem(name: string): string {
  const withoutExt = name.replace(/\.[^./\\]+$/, "");
  const cleaned = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return cleaned || "file";
}

/**
 * Validasi bahwa URL lampiran benar-benar berasal dari storage aplikasi sendiri
 * (lokal `/uploads/...` atau bucket Supabase `tryout-files`), mencegah SSRF / IP-logger / XSS URL.
 */
export function isTrustedStorageUrl(rawUrl: string): boolean {
  const url = rawUrl.trim();
  if (!url) return false;

  if (url.startsWith("/uploads/")) {
    return (
      !url.startsWith("//") &&
      !url.includes("..") &&
      !url.includes("\\") &&
      /^\/uploads\/(modules|banners|proofs)\/[a-zA-Z0-9._-]+$/.test(url)
    );
  }

  const configuredSupabase = (
    process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL
  ).replace(/\/$/, "");
  const expectedPrefix = `${configuredSupabase}/storage/v1/object/public/${BUCKET_NAME}/`;

  return url.startsWith(expectedPrefix) && !url.includes("..");
}

/**
 * Ensures the public bucket `tryout-files` exists in Supabase Storage.
 */
async function ensureSupabaseBucket(supabaseUrl: string, serviceRoleKey: string) {
  try {
    await fetch(`${supabaseUrl}/storage/v1/bucket`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serviceRoleKey}`,
        apikey: serviceRoleKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        id: BUCKET_NAME,
        name: BUCKET_NAME,
        public: true,
      }),
    });
  } catch {
    // Ignore if bucket already exists
  }
}

/**
 * Uploads a File (PDF / Image) to Supabase Storage (`tryout-files` public bucket).
 * If `SUPABASE_SERVICE_ROLE_KEY` is not yet configured in `.env.local`,
 * automatically falls back to saving into `public/uploads/<folder>/...` so uploads work immediately.
 */
export async function uploadFileToStorage(
  file: File,
  folder: "modules" | "banners" | "proofs" = "modules"
): Promise<UploadResult> {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const detected = detectVerifiedFileSignature(buffer);
  if (!detected) {
    throw new StorageValidationError(
      "Format file tidak didukung atau isi file tidak valid (hanya menerima PDF, JPG, PNG, WEBP, atau GIF asli)."
    );
  }

  if (
    (folder === "proofs" || folder === "banners") &&
    detected.kind !== "image"
  ) {
    throw new StorageValidationError(
      "File harus berupa gambar asli berformat JPG, PNG, WEBP, atau GIF."
    );
  }

  const safeStem = sanitizeFileStem(file.name || "file");
  const uniqueFileName = `${randomUUID()}-${safeStem}${detected.ext}`;
  const objectPath = `${folder}/${uniqueFileName}`;

  const supabaseUrl = (
    process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL
  ).replace(/\/$/, "");
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    "";

  // 1. Jika SUPABASE_SERVICE_ROLE_KEY sudah diisi -> Upload langsung ke Supabase Storage
  if (serviceKey) {
    await ensureSupabaseBucket(supabaseUrl, serviceKey);

    const uploadRes = await fetch(
      `${supabaseUrl}/storage/v1/object/${BUCKET_NAME}/${objectPath}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
          "Content-Type": detected.mime,
          "x-upsert": "true",
        },
        body: buffer,
      }
    );

    if (uploadRes.ok) {
      return {
        url: `${supabaseUrl}/storage/v1/object/public/${BUCKET_NAME}/${objectPath}`,
        storage: "supabase",
        fileName: file.name,
      };
    }
  }

  // 2. Fallback Otomatis ke Local Public Directory (`public/uploads/<folder>/...`)
  // agar di localhost tetap berjalan 100% tanpa error meski key Supabase belum ditempel
  const uploadDir = path.join(process.cwd(), "public", "uploads", folder);
  await mkdir(uploadDir, { recursive: true });

  const localFilePath = path.join(uploadDir, uniqueFileName);
  await writeFile(localFilePath, buffer);

  return {
    url: `/uploads/${folder}/${uniqueFileName}`,
    storage: "local",
    fileName: file.name,
  };
}

/**
 * Menghapus 1 file lama dari Supabase Storage (`tryout-files`) atau folder lokal (`public/uploads/...`).
 * Hanya mengeksekusi penghapusan bila URL terverifikasi milik storage aplikasi sendiri (`isTrustedStorageUrl`),
 * dan dibungkus aman agar kegagalan jaringan tidak pernah menggagalkan transaksi database utama.
 */
export async function deleteFileFromStorage(
  rawUrl: string | null | undefined,
): Promise<boolean> {
  const url = (rawUrl ?? "").trim();
  if (!url || !isTrustedStorageUrl(url)) {
    return false;
  }

  // 1. Penghapusan File Lokal (`/uploads/<folder>/<filename>`)
  if (url.startsWith("/uploads/")) {
    try {
      const uploadsRoot = path.resolve(process.cwd(), "public", "uploads");
      const relativeSubpath = url.replace(/^\/uploads\//, "");
      const targetPath = path.resolve(uploadsRoot, relativeSubpath);

      if (
        !targetPath.startsWith(uploadsRoot + path.sep) &&
        targetPath !== uploadsRoot
      ) {
        return false;
      }

      await unlink(targetPath);
      return true;
    } catch {
      return false;
    }
  }

  // 2. Penghapusan Objek di Bucket Supabase Storage (`tryout-files`)
  const supabaseUrl = (
    process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL
  ).replace(/\/$/, "");
  const publicPrefix = `${supabaseUrl}/storage/v1/object/public/${BUCKET_NAME}/`;

  if (!url.startsWith(publicPrefix)) {
    return false;
  }

  const objectPath = url.slice(publicPrefix.length);
  if (!objectPath || objectPath.includes("..")) {
    return false;
  }

  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    "";
  if (!serviceKey) {
    return false;
  }

  try {
    const res = await fetch(
      `${supabaseUrl}/storage/v1/object/${BUCKET_NAME}/${objectPath}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
        },
      },
    );
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Menghapus sekumpulan URL file lama secara paralel (otomatis melewati duplikat & nilai kosong).
 */
export async function deleteFilesFromStorage(
  urls: Array<string | null | undefined>,
): Promise<void> {
  const uniqueUrls = Array.from(
    new Set(urls.map((u) => (u ?? "").trim()).filter(Boolean)),
  );
  if (uniqueUrls.length === 0) return;

  await Promise.allSettled(uniqueUrls.map((u) => deleteFileFromStorage(u)));
}
