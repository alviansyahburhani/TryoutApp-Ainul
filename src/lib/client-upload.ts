"use client";

export type UploadFolder = "modules" | "banners" | "proofs";

export const CLIENT_MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB
export const CLIENT_MAX_PDF_BYTES = 25 * 1024 * 1024; // 25 MB

export type ClientUploadResult =
  | { ok: true; url: string; fileName: string }
  | { ok: false; error: string };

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
  if (res.status === 413) {
    throw new Error(
      "Ukuran file melebihi batas maksimal server (4 MB untuk gambar / 25 MB untuk PDF modul).",
    );
  }
  const text = await res.text();
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>;
    if (!res.ok) {
      throw new Error(
        typeof parsed.error === "string" ? parsed.error : fallbackError,
      );
    }
    return parsed;
  } catch (err) {
    if (err instanceof Error && err.message !== text && !err.message.includes("JSON")) {
      throw err;
    }
    throw new Error(
      res.status >= 400
        ? fallbackError
        : "Respons server tidak valid saat mengunggah file.",
    );
  }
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
      // Semua upload Gambar dibatasi maksimal 4 MB sesuai kesepakatan standar Vercel
      const allowedImageTypes = [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
        "image/gif",
      ];
      if (!allowedImageTypes.includes(mimeLower)) {
        return {
          ok: false,
          error: "Format gambar harus berupa JPG, PNG, WEBP, atau GIF.",
        };
      }

      if (file.size > CLIENT_MAX_IMAGE_BYTES) {
        return {
          ok: false,
          error: "Ukuran gambar maksimal adalah 4 MB.",
        };
      }
    }

    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", folder);

    const formRes = await fetch("/api/upload", {
      method: "POST",
      body: fd,
    });

    const formDataJson = await parseJsonSafe(
      formRes,
      "Gagal mengunggah file. Silakan coba lagi.",
    );

    if (typeof formDataJson.url !== "string" || !formDataJson.url) {
      return { ok: false, error: "URL hasil unggahan tidak ditemukan." };
    }

    return {
      ok: true,
      url: formDataJson.url,
      fileName: file.name,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Terjadi gangguan jaringan saat mengunggah file.",
    };
  }
}
