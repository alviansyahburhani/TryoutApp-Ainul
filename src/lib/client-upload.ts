"use client";

export type UploadFolder = "modules" | "banners" | "proofs";

export const CLIENT_MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB (setelah kompresi)
export const CLIENT_MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB (batas aman memori browser HP sebelum kompresi)
export const CLIENT_MAX_PDF_BYTES = 25 * 1024 * 1024; // 25 MB
const UPLOAD_REQUEST_TIMEOUT_MS = 25_000; // 25 detik timeout anti-macet

export type ClientUploadResult =
  | { ok: true; url: string; fileName: string }
  | { ok: false; error: string };

/**
 * Validasi awal file gambar sebelum diproses/diunggah agar pesan kegagalan spesifik & mudah dipahami peserta.
 */
export async function validateClientImageFile(
  file: File | null | undefined,
): Promise<string | null> {
  if (!file || file.size <= 0) {
    return "File gambar kosong atau tidak terbaca. Silakan pilih ulang screenshot Anda.";
  }

  const mimeLower = (file.type || "").toLowerCase();
  const nameLower = (file.name || "").toLowerCase();

  if (
    mimeLower.includes("heic") ||
    mimeLower.includes("heif") ||
    nameLower.endsWith(".heic") ||
    nameLower.endsWith(".heif")
  ) {
    return "Format foto HEIC/HEIF (bawaan kamera iPhone) tidak didukung langsung. Silakan unggah hasil screenshot berformat PNG atau JPG.";
  }

  if (
    mimeLower === "application/pdf" ||
    nameLower.endsWith(".pdf") ||
    nameLower.endsWith(".doc") ||
    nameLower.endsWith(".docx")
  ) {
    return "File dokumen (PDF/Word) tidak diterima pada kolom bukti gambar. Harap pilih foto/screenshot berformat JPG, PNG, atau WebP.";
  }

  if (file.size > CLIENT_MAX_RAW_IMAGE_BYTES) {
    return "Ukuran foto asli terlalu besar (lebih dari 15 MB). Harap gunakan gambar screenshot biasa (JPG/PNG/WebP).";
  }

  // Verifikasi magic bytes asli di sisi browser agar file palsu/rusak langsung tertolak sebelum memakan bandwidth VPS
  try {
    const slice = await file.slice(0, 12).arrayBuffer();
    const b = new Uint8Array(slice);
    const isJpeg = b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    const isPng =
      b.length >= 8 &&
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47;
    const isGif =
      b.length >= 6 &&
      b[0] === 0x47 &&
      b[1] === 0x49 &&
      b[2] === 0x46 &&
      b[3] === 0x38;
    const isWebp =
      b.length >= 12 &&
      b[0] === 0x52 &&
      b[1] === 0x49 &&
      b[2] === 0x46 &&
      b[3] === 0x46 &&
      b[8] === 0x57 &&
      b[9] === 0x45 &&
      b[10] === 0x42 &&
      b[11] === 0x50;

    if (!isJpeg && !isPng && !isGif && !isWebp) {
      return "Format file tidak didukung atau gambar rusak. Pastikan memilih gambar asli berformat JPG, PNG, atau WebP.";
    }
  } catch {
    return "Gagal membaca file dari perangkat Anda. Silakan pilih ulang gambar.";
  }

  return null;
}

function canvasToBlobAsync(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), mimeType, quality);
    } catch {
      resolve(null);
    }
  });
}

function drawSourceToCanvas(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  maxDimension: number,
): HTMLCanvasElement | null {
  let width = srcWidth;
  let height = srcHeight;
  if (!width || !height) return null;

  if (width > maxDimension || height > maxDimension) {
    const ratio = Math.min(maxDimension / width, maxDimension / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return null;

  // Latar putih bersih agar PNG transparan tetap terbaca tajam saat dikonversi ke JPEG cepat ala WhatsApp
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source, 0, 0, width, height);
  return canvas;
}

/**
 * Kompresi gambar super cepat bergaya WhatsApp (~15-35 ms):
 * - File kecil (<= 160 KB) langsung dilewati (0 ms).
 * - Menggunakan `createImageBitmap` (hardware multi-thread decode) + resize maks `1280px`
 *   + hardware SIMD JPEG encoder (`quality = 0.74`), menghasilkan ukuran ~60-130 KB dalam sekejap.
 */
export async function compressImageFileToWebp(
  file: File,
  maxDimension = 1280,
  quality = 0.74,
): Promise<File> {
  if (
    typeof window === "undefined" ||
    file.type === "image/gif" ||
    file.size <= 0 ||
    file.size <= 160 * 1024
  ) {
    return file;
  }

  const baseStem = file.name.replace(/\.[^.]+$/, "") || "bukti-syarat";

  async function encodeCanvasFast(
    canvas: HTMLCanvasElement,
  ): Promise<File> {
    const qualitySteps = [quality, 0.58, 0.44];
    for (const q of qualitySteps) {
      const blob = await canvasToBlobAsync(canvas, "image/jpeg", q);
      if (!blob) break;

      if (blob.size >= file.size && file.size <= CLIENT_MAX_IMAGE_BYTES) {
        return file;
      }

      if (
        blob.size <= CLIENT_MAX_IMAGE_BYTES ||
        q === qualitySteps[qualitySteps.length - 1]
      ) {
        return new File([blob], `${baseStem}.jpg`, {
          type: "image/jpeg",
          lastModified: Date.now(),
        });
      }
    }
    return file;
  }

  // Jalur Cepat Utama: Hardware Off-Thread Decode via `createImageBitmap`
  if (typeof window.createImageBitmap === "function") {
    try {
      const bitmap = await window.createImageBitmap(file);
      try {
        const canvas = drawSourceToCanvas(
          bitmap,
          bitmap.width,
          bitmap.height,
          maxDimension,
        );
        if (canvas) {
          return await encodeCanvasFast(canvas);
        }
      } finally {
        bitmap.close();
      }
    } catch {
      // Lanjut ke fallback HTMLImageElement di bawah
    }
  }

  // Fallback Browser Lawas
  return new Promise<File>((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();

    img.onload = async () => {
      URL.revokeObjectURL(objectUrl);
      try {
        const canvas = drawSourceToCanvas(
          img,
          img.naturalWidth || img.width,
          img.naturalHeight || img.height,
          maxDimension,
        );
        if (!canvas) {
          resolve(file);
          return;
        }
        resolve(await encodeCanvasFast(canvas));
      } catch {
        resolve(file);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

async function readFirst5BytesHex(file: File): Promise<string> {
  const slice = file.slice(0, 5);
  const buf = await slice.arrayBuffer();
  const bytes = new Uint8Array(buf);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function parseJsonSafe(
  res: Response,
  fallbackError: string,
): Promise<Record<string, unknown>> {
  if (res.status === 401) {
    throw new Error(
      "Sesi login Anda telah berakhir. Silakan muat ulang halaman dan login kembali.",
    );
  }
  if (res.status === 413) {
    throw new Error(
      "Ukuran file melebihi batas maksimal server (maksimal 4 MB untuk gambar).",
    );
  }
  if (res.status === 429) {
    throw new Error(
      "Terlalu banyak percobaan unggah dalam waktu singkat. Silakan tunggu beberapa menit lalu coba lagi.",
    );
  }
  if (res.status === 502 || res.status === 503 || res.status === 504) {
    throw new Error(
      "Server sedang sibuk atau koneksi terputus saat mengunggah file. Silakan coba lagi.",
    );
  }

  const text = await res.text();
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    if (!res.ok) {
      throw new Error(
        typeof parsed.error === "string" && parsed.error.trim()
          ? parsed.error
          : fallbackError,
      );
    }
    return parsed;
  } catch (err) {
    if (
      err instanceof Error &&
      err.message !== text &&
      !err.message.includes("JSON") &&
      !err.message.includes("Unexpected token")
    ) {
      throw err;
    }
    throw new Error(
      res.status >= 400
        ? fallbackError
        : "Respons server tidak valid saat mengunggah file. Silakan coba lagi.",
    );
  }
}

function normalizeClientUploadErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    const msg = err.message || "";
    const lower = msg.toLowerCase();
    if (err.name === "AbortError" || lower.includes("aborted")) {
      return "Waktu unggah habis karena koneksi internet lambat (timeout 25 detik). Periksa sinyal Anda lalu coba lagi.";
    }
    if (
      lower.includes("failed to fetch") ||
      lower.includes("networkerror") ||
      lower.includes("load failed") ||
      lower.includes("network request failed")
    ) {
      return "Koneksi internet terputus atau server tidak dapat dijangkau saat mengunggah file. Periksa jaringan Anda lalu coba lagi.";
    }
    return msg;
  }
  return "Terjadi gangguan jaringan saat mengunggah file. Silakan coba lagi.";
}

/**
 * Helper tunggal upload file di sisi browser (tanpa duplikasi logika):
 * - Gambar (Chat, Bukti Bayar, Banner, Cover, QRIS, Soal): dibatasi maks 4 MB.
 * - PDF Modul (Admin): dibatasi maks 25 MB & menggunakan Signed Direct Upload ke Supabase Storage
 *   agar melewati batas 4,5 MB Vercel Serverless Function secara resmi dan aman.
 */
export async function uploadFileClient(params: {
  file: File;
  folder: UploadFolder;
}): Promise<ClientUploadResult> {
  const { file, folder } = params;

  if (!file || file.size <= 0) {
    return { ok: false, error: "File tidak valid atau kosong." };
  }

  const mimeLower = (file.type || "").toLowerCase();
  const nameLower = (file.name || "").toLowerCase();
  const isPdf =
    folder === "modules" &&
    (mimeLower === "application/pdf" || nameLower.endsWith(".pdf"));

  try {
    if (isPdf) {
      if (file.size > CLIENT_MAX_PDF_BYTES) {
        return {
          ok: false,
          error: "Ukuran file PDF modul maksimal adalah 25 MB per file.",
        };
      }

      const headerHex = await readFirst5BytesHex(file);
      if (headerHex.toLowerCase() !== "255044462d") {
        return {
          ok: false,
          error: "File yang dipilih bukan dokumen PDF asli yang valid.",
        };
      }

      // 1. Minta Signed Upload URL sekali pakai ke server (verifikasi Admin di server)
      const presignRes = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "presign-pdf",
          folder: "modules",
          fileName: file.name,
          fileSize: file.size,
          headerHex,
        }),
      });

      const presignData = await parseJsonSafe(
        presignRes,
        "Gagal menyiapkan izin unggah PDF modul.",
      );

      if (
        presignData.mode === "direct" &&
        typeof presignData.signedUploadUrl === "string" &&
        typeof presignData.url === "string"
      ) {
        const directPut = await fetch(presignData.signedUploadUrl, {
          method: "PUT",
          headers: {
            "Content-Type": "application/pdf",
          },
          body: file,
        });

        if (!directPut.ok) {
          return {
            ok: false,
            error:
              "Gagal mengunggah file PDF ke penyimpanan cloud. Silakan coba lagi.",
          };
        }

        return {
          ok: true,
          url: presignData.url,
          fileName: file.name,
        };
      }
      // Jika mode === "fallback-form" (development lokal tanpa key Supabase), lanjut ke FormData di bawah
    } else {
      const imageValidationErr = await validateClientImageFile(file);
      if (imageValidationErr) {
        return { ok: false, error: imageValidationErr };
      }

      if (file.size > CLIENT_MAX_IMAGE_BYTES) {
        return {
          ok: false,
          error:
            "Ukuran gambar setelah dikompresi masih melebihi batas 4 MB. Gunakan gambar screenshot dengan resolusi standar.",
        };
      }
    }

    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", folder);

    const controller = new AbortController();
    const timer = window.setTimeout(
      () => controller.abort(),
      UPLOAD_REQUEST_TIMEOUT_MS,
    );

    let formRes: Response;
    try {
      formRes = await fetch("/api/upload", {
        method: "POST",
        body: fd,
        signal: controller.signal,
      });
    } finally {
      window.clearTimeout(timer);
    }

    const formDataJson = await parseJsonSafe(
      formRes,
      "Gagal mengunggah file ke server. Silakan coba lagi.",
    );

    if (typeof formDataJson.url !== "string" || !formDataJson.url) {
      return {
        ok: false,
        error: "Server tidak mengembalikan alamat file unggahan. Silakan coba lagi.",
      };
    }

    return {
      ok: true,
      url: formDataJson.url,
      fileName: file.name,
    };
  } catch (err) {
    return {
      ok: false,
      error: normalizeClientUploadErrorMessage(err),
    };
  }
}
