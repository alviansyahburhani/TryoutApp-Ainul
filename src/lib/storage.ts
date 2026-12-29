import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { access, mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const DEFAULT_SUPABASE_URL = "https://ogmnxetftuzfbzfhbbhf.supabase.co";
const BUCKET_NAME = "tryout-files";
const PRIVATE_MODULES_BUCKET = "tryout-modules-private";
const PRIVATE_PROOFS_BUCKET = "tryout-proofs-private";
const PROOF_OWNER_TAG_REGEX = /^\/uploads\/proofs\/p_([0-9a-f]{24})_[a-zA-Z0-9._-]+$/;

/**
 * Menghasilkan tag kepemilikan kriptografis (HMAC-SHA256 24 hex) untuk nama file bukti (`proofs/`)
 * tanpa membocorkan `userId` asli di URL gambar.
 */
export function computeProofOwnerTag(userId: string): string {
  const configuredSecret =
    process.env.AUTH_SECRET?.trim() || process.env.NEXTAUTH_SECRET?.trim() || "";
  if (!configuredSecret && process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET wajib dikonfigurasi pada environment produksi.");
  }
  const secret = configuredSecret || "dev-only-local-proof-owner-key";
  return createHmac("sha256", secret)
    .update(`proof-owner:${userId}`)
    .digest("hex")
    .slice(0, 24);
}

/**
 * Mengambil tag kepemilikan `p_<24hex>_` dari URL `/uploads/proofs/...` (mengembalikan `null` untuk file bukti lama sebelum fitur ini).
 */
export function extractProofOwnerTag(rawUrl: string): string | null {
  const match = PROOF_OWNER_TAG_REGEX.exec(rawUrl.trim());
  return match ? match[1] : null;
}

/**
 * Memeriksa secara constant-time apakah URL `/uploads/proofs/...` memiliki tanda kepemilikan milik `userId` tersebut.
 */
export function isProofUrlStampedForUser(
  userId: string,
  rawUrl: string,
): boolean {
  const fileTag = extractProofOwnerTag(rawUrl);
  if (!fileTag) return false;
  const expectedTag = computeProofOwnerTag(userId);
  const a = Buffer.from(fileTag, "utf8");
  const b = Buffer.from(expectedTag, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Direktori penyimpanan file lokal persisten (di luar `public/` agar PDF modul 100% privat
 * dan aman dipasang ke Docker Volume `/app/storage_uploads` di VPS).
 */
export function getLocalUploadsRoot(): string {
  const configured = process.env.STORAGE_LOCAL_DIR?.trim();
  if (configured) {
    return path.resolve(/* turbopackIgnore: true */ configured);
  }
  return path.resolve(/* turbopackIgnore: true */ process.cwd(), "storage_uploads");
}

/**
 * Mencari lokasi fisik file lokal `/uploads/<folder>/<filename>` di `STORAGE_LOCAL_DIR`
 * (dengan fallback baca ke `public/uploads` lama bila ada file development terdahulu).
 */
export async function resolveExistingLocalUploadPath(
  relativeUploadUrl: string,
): Promise<string | null> {
  const cleanUrl = relativeUploadUrl.trim();
  if (
    !cleanUrl.startsWith("/uploads/") ||
    cleanUrl.includes("..") ||
    cleanUrl.includes("\\") ||
    !/^\/uploads\/(modules|banners|proofs)\/[a-zA-Z0-9._-]+$/.test(cleanUrl)
  ) {
    return null;
  }

  const relativeSubpath = cleanUrl.replace(/^\/uploads\//, "");
  const primaryRoot = getLocalUploadsRoot();
  const legacyRoot = path.resolve(
    /* turbopackIgnore: true */ process.cwd(),
    "public",
    "uploads",
  );

  for (const rootDir of [primaryRoot, legacyRoot]) {
    const candidate = path.resolve(
      /* turbopackIgnore: true */ rootDir,
      relativeSubpath,
    );
    if (
      candidate.startsWith(rootDir + path.sep) &&
      candidate !== rootDir
    ) {
      try {
        await access(candidate);
        return candidate;
      } catch {
        // Lanjut cek lokasi fallback berikutnya
      }
    }
  }

  return null;
}

export const MAX_IMAGE_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB
export const MAX_PDF_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB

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
  const publicPrefix = `${configuredSupabase}/storage/v1/object/public/${BUCKET_NAME}/`;
  const privateModulePrefix = `${configuredSupabase}/storage/v1/object/authenticated/${PRIVATE_MODULES_BUCKET}/`;
  const privateProofPrefix = `${configuredSupabase}/storage/v1/object/authenticated/${PRIVATE_PROOFS_BUCKET}/`;

  return (
    (url.startsWith(publicPrefix) ||
      url.startsWith(privateModulePrefix) ||
      url.startsWith(privateProofPrefix)) &&
    !url.includes("..")
  );
}

const ensuredSupabaseBuckets = new Set<string>();

/**
 * Ensures the target bucket exists in Supabase Storage (di-cache per proses agar tidak memperlambat upload).
 */
async function ensureSupabaseBucket(
  supabaseUrl: string,
  serviceRoleKey: string,
  bucketName = BUCKET_NAME,
  isPublic = true,
) {
  const cacheKey = `${supabaseUrl}::${bucketName}`;
  if (ensuredSupabaseBuckets.has(cacheKey)) return;
  try {
    await fetch(`${supabaseUrl}/storage/v1/bucket`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serviceRoleKey}`,
        apikey: serviceRoleKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        id: bucketName,
        name: bucketName,
        public: isPublic,
      }),
    });
    ensuredSupabaseBuckets.add(cacheKey);
  } catch {
    // Ignore if bucket already exists
  }
}

function shouldUseSupabaseUpload(): boolean {
  return process.env.STORAGE_PROVIDER?.trim().toLowerCase() === "supabase";
}

function getSupabaseCredentials(): {
  supabaseUrl: string;
  serviceKey: string;
} {
  const supabaseUrl = (
    process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL
  ).replace(/\/$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  return { supabaseUrl, serviceKey };
}

function normalizeSupabaseSignedPath(
  supabaseUrl: string,
  rawSignedPath: string,
): string {
  if (rawSignedPath.startsWith("http://") || rawSignedPath.startsWith("https://")) {
    return rawSignedPath;
  }
  if (rawSignedPath.startsWith("/storage/v1/")) {
    return `${supabaseUrl}${rawSignedPath}`;
  }
  const cleanRel = rawSignedPath.startsWith("/")
    ? rawSignedPath
    : `/${rawSignedPath}`;
  return `${supabaseUrl}/storage/v1${cleanRel}`;
}

/**
 * Membuat Signed Upload URL sekali pakai untuk upload PDF Modul langsung dari browser ke Supabase Storage
 * (melewati batas body 4,5 MB Vercel Serverless Function secara resmi & aman).
 * Mengembalikan `null` bila `SUPABASE_SERVICE_ROLE_KEY` belum dikonfigurasi (mode lokal).
 */
export async function createSignedModulePdfUploadUrl(params: {
  fileName: string;
  fileSize: number;
  headerHex: string;
}): Promise<{
  signedUploadUrl: string;
  storedUrl: string;
  fileName: string;
} | null> {
  if (params.fileSize <= 0 || params.fileSize > MAX_PDF_UPLOAD_BYTES) {
    throw new StorageValidationError(
      "Ukuran file PDF modul maksimal adalah 25 MB per file.",
    );
  }

  // "%PDF-" dalam hex adalah 255044462d
  if (params.headerHex.toLowerCase() !== "255044462d") {
    throw new StorageValidationError(
      "File harus berupa dokumen PDF asli yang valid.",
    );
  }

  if (!shouldUseSupabaseUpload()) {
    return null;
  }

  const { supabaseUrl, serviceKey } = getSupabaseCredentials();
  if (!serviceKey) {
    return null;
  }

  await ensureSupabaseBucket(
    supabaseUrl,
    serviceKey,
    PRIVATE_MODULES_BUCKET,
    false,
  );

  const safeStem = sanitizeFileStem(params.fileName || "modul");
  const uniqueFileName = `${randomUUID()}-${safeStem}.pdf`;
  const objectPath = `modules/${uniqueFileName}`;

  const res = await fetch(
    `${supabaseUrl}/storage/v1/object/upload/sign/${PRIVATE_MODULES_BUCKET}/${objectPath}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    },
  );

  if (!res.ok) {
    throw new StorageValidationError(
      "Gagal membuat izin unggah PDF ke Supabase Storage. Periksa SUPABASE_SERVICE_ROLE_KEY Anda.",
    );
  }

  const data = (await res.json()) as {
    url?: string;
    signedURL?: string;
    signedUrl?: string;
  };
  const rawSigned = data.url || data.signedURL || data.signedUrl;
  if (!rawSigned) {
    throw new StorageValidationError(
      "Respons Signed Upload URL dari Supabase tidak lengkap.",
    );
  }

  return {
    signedUploadUrl: normalizeSupabaseSignedPath(supabaseUrl, rawSigned),
    storedUrl: `${supabaseUrl}/storage/v1/object/authenticated/${PRIVATE_MODULES_BUCKET}/${objectPath}`,
    fileName: params.fileName,
  };
}

/**
 * Membuat Signed Read URL berumur pendek (default 60 detik) untuk membaca PDF Modul dari Supabase
 * tanpa terbentur batas response 4,5 MB Vercel Serverless Function.
 */
export async function createSignedStorageReadUrl(
  rawUrl: string,
  expiresInSeconds = 60,
): Promise<string | null> {
  const url = rawUrl.trim();
  if (!isTrustedStorageUrl(url) || url.startsWith("/uploads/")) {
    return null;
  }

  const { supabaseUrl, serviceKey } = getSupabaseCredentials();
  const publicPrefix = `${supabaseUrl}/storage/v1/object/public/${BUCKET_NAME}/`;
  const privatePrefix = `${supabaseUrl}/storage/v1/object/authenticated/${PRIVATE_MODULES_BUCKET}/`;

  let bucket = "";
  let objectPath = "";

  if (url.startsWith(privatePrefix)) {
    bucket = PRIVATE_MODULES_BUCKET;
    objectPath = url.slice(privatePrefix.length);
  } else if (url.startsWith(publicPrefix)) {
    bucket = BUCKET_NAME;
    objectPath = url.slice(publicPrefix.length);
  } else {
    return null;
  }

  if (!objectPath || objectPath.includes("..")) {
    return null;
  }

  if (!serviceKey) {
    // Jika file lama berada di bucket public namun serviceKey lokal kosong
    return bucket === BUCKET_NAME ? url : null;
  }

  try {
    const res = await fetch(
      `${supabaseUrl}/storage/v1/object/sign/${bucket}/${objectPath}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ expiresIn: expiresInSeconds }),
      },
    );

    if (!res.ok) {
      return bucket === BUCKET_NAME ? url : null;
    }

    const data = (await res.json()) as {
      signedURL?: string;
      signedUrl?: string;
      url?: string;
    };
    const rawSigned = data.signedURL || data.signedUrl || data.url;
    if (!rawSigned) {
      return bucket === BUCKET_NAME ? url : null;
    }

    return normalizeSupabaseSignedPath(supabaseUrl, rawSigned);
  } catch {
    return bucket === BUCKET_NAME ? url : null;
  }
}

/**
 * Mengambil isi biner file bukti dari bucket privat Supabase (`tryout-proofs-private`)
 * apabila `STORAGE_PROVIDER=supabase` digunakan dan file tidak disimpan di disk lokal.
 */
export async function fetchPrivateSupabaseProofBuffer(
  filename: string,
): Promise<Buffer | null> {
  if (
    !filename ||
    filename.includes("..") ||
    !/^[a-zA-Z0-9._-]+$/.test(filename)
  ) {
    return null;
  }
  const { supabaseUrl, serviceKey } = getSupabaseCredentials();
  if (!serviceKey) return null;

  try {
    const res = await fetch(
      `${supabaseUrl}/storage/v1/object/authenticated/${PRIVATE_PROOFS_BUCKET}/proofs/${filename}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
        },
        cache: "no-store",
      },
    );
    if (!res.ok) return null;
    const arr = await res.arrayBuffer();
    return Buffer.from(arr);
  } catch {
    return null;
  }
}

/**
 * Uploads a File (PDF / Image) to persistent local storage (`STORAGE_LOCAL_DIR`) or Supabase Storage.
 * Folder `proofs` selalu diberi tanda kepemilikan pengunggah (`p_<hmac>_`) dan tidak pernah ditaruh di bucket publik.
 */
export async function uploadFileToStorage(
  file: File,
  folder: "modules" | "banners" | "proofs" = "modules",
  options?: { ownerUserId?: string },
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
  const ownerPrefix =
    folder === "proofs" && options?.ownerUserId
      ? `p_${computeProofOwnerTag(options.ownerUserId)}_`
      : "";
  const uniqueFileName = `${ownerPrefix}${randomUUID()}-${safeStem}${detected.ext}`;
  const objectPath = `${folder}/${uniqueFileName}`;

  const supabaseUrl = (
    process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL
  ).replace(/\/$/, "");
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    "";

  // 1. Hanya gunakan upload ke Supabase Storage bila secara eksplisit disetel `STORAGE_PROVIDER=supabase`.
  //    Khusus `proofs`, unggah ke bucket PRIVAT `tryout-proofs-private` dan kembalikan URL internal `/uploads/proofs/...`
  //    agar setiap pembacaan tetap wajib melewati pemeriksaan kepemilikan & role di server aplikasi.
  if (shouldUseSupabaseUpload() && serviceKey) {
    if (folder === "proofs") {
      await ensureSupabaseBucket(
        supabaseUrl,
        serviceKey,
        PRIVATE_PROOFS_BUCKET,
        false,
      );

      const uploadProofRes = await fetch(
        `${supabaseUrl}/storage/v1/object/${PRIVATE_PROOFS_BUCKET}/${objectPath}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${serviceKey}`,
            apikey: serviceKey,
            "Content-Type": detected.mime,
            "x-upsert": "true",
          },
          body: buffer,
        },
      );

      if (uploadProofRes.ok) {
        return {
          url: `/uploads/proofs/${uniqueFileName}`,
          storage: "supabase",
          fileName: file.name,
        };
      }
    } else {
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
        },
      );

      if (uploadRes.ok) {
        return {
          url: `${supabaseUrl}/storage/v1/object/public/${BUCKET_NAME}/${objectPath}`,
          storage: "supabase",
          fileName: file.name,
        };
      }
    }
  }

  // 2. Penyimpanan Lokal Persisten (`STORAGE_LOCAL_DIR/<folder>/...` di VPS atau `storage_uploads/` di lokal)
  const uploadDir = path.join(
    /* turbopackIgnore: true */ getLocalUploadsRoot(),
    folder,
  );
  await mkdir(uploadDir, { recursive: true });

  const localFilePath = path.join(
    /* turbopackIgnore: true */ uploadDir,
    uniqueFileName,
  );
  await writeFile(localFilePath, buffer);

  return {
    url: `/uploads/${folder}/${uniqueFileName}`,
    storage: "local",
    fileName: file.name,
  };
}

/**
 * Menghapus 1 file lama dari storage lokal VPS (`STORAGE_LOCAL_DIR`) atau Supabase Storage.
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

  // 1. Penghapusan File Lokal (`/uploads/<folder>/<filename>`) di direktori utama maupun legacy,
  //    serta di bucket privat `tryout-proofs-private` bila `STORAGE_PROVIDER=supabase` aktif.
  if (url.startsWith("/uploads/")) {
    const relativeSubpath = url.replace(/^\/uploads\//, "");
    const roots = [
      getLocalUploadsRoot(),
      path.resolve(/* turbopackIgnore: true */ process.cwd(), "public", "uploads"),
    ];
    let deletedAny = false;

    for (const uploadsRoot of roots) {
      const targetPath = path.resolve(
        /* turbopackIgnore: true */ uploadsRoot,
        relativeSubpath,
      );
      if (
        !targetPath.startsWith(uploadsRoot + path.sep) ||
        targetPath === uploadsRoot
      ) {
        continue;
      }
      try {
        await unlink(targetPath);
        deletedAny = true;
      } catch {
        // File tidak ada di root ini
      }
    }

    if (url.startsWith("/uploads/proofs/") && shouldUseSupabaseUpload()) {
      const { supabaseUrl, serviceKey } = getSupabaseCredentials();
      if (serviceKey) {
        try {
          const res = await fetch(
            `${supabaseUrl}/storage/v1/object/${PRIVATE_PROOFS_BUCKET}/${relativeSubpath}`,
            {
              method: "DELETE",
              headers: {
                Authorization: `Bearer ${serviceKey}`,
                apikey: serviceKey,
              },
            },
          );
          if (res.ok) deletedAny = true;
        } catch {
          // Abaikan gangguan jaringan saat pembersihan
        }
      }
    }

    return deletedAny;
  }

  // 2. Penghapusan Objek di Bucket Supabase Storage (`tryout-files`, `tryout-modules-private`, atau `tryout-proofs-private`)
  const supabaseUrl = (
    process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL
  ).replace(/\/$/, "");
  const publicPrefix = `${supabaseUrl}/storage/v1/object/public/${BUCKET_NAME}/`;
  const privatePrefix = `${supabaseUrl}/storage/v1/object/authenticated/${PRIVATE_MODULES_BUCKET}/`;
  const privateProofPrefix = `${supabaseUrl}/storage/v1/object/authenticated/${PRIVATE_PROOFS_BUCKET}/`;

  let targetBucket = "";
  let objectPath = "";

  if (url.startsWith(privatePrefix)) {
    targetBucket = PRIVATE_MODULES_BUCKET;
    objectPath = url.slice(privatePrefix.length);
  } else if (url.startsWith(privateProofPrefix)) {
    targetBucket = PRIVATE_PROOFS_BUCKET;
    objectPath = url.slice(privateProofPrefix.length);
  } else if (url.startsWith(publicPrefix)) {
    targetBucket = BUCKET_NAME;
    objectPath = url.slice(publicPrefix.length);
  } else {
    return false;
  }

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
      `${supabaseUrl}/storage/v1/object/${targetBucket}/${objectPath}`,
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
