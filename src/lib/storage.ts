import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const DEFAULT_SUPABASE_URL = "https://ogmnxetftuzfbzfhbbhf.supabase.co";
const BUCKET_NAME = "tryout-files";

export interface UploadResult {
  url: string;
  storage: "supabase" | "local";
  fileName: string;
}

function sanitizeFileName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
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

  const safeName = sanitizeFileName(file.name || "document.pdf");
  const uniqueFileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;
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
          "Content-Type": file.type || "application/pdf",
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
