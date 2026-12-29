import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import {
  createSignedModulePdfUploadUrl,
  MAX_IMAGE_UPLOAD_BYTES,
  MAX_PDF_UPLOAD_BYTES,
  StorageValidationError,
  uploadFileToStorage,
} from "@/lib/storage";

const ALLOWED_FOLDERS = new Set(["modules", "banners", "proofs"]);

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Sesi tidak valid. Silakan login kembali." },
        { status: 401 }
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, role: true, isBanned: true },
    });
    if (!dbUser || dbUser.isBanned) {
      return NextResponse.json(
        { error: "Akses ditolak. Akun tidak ditemukan atau diblokir." },
        { status: 403 }
      );
    }

    const isAdmin = dbUser.role === "ADMIN";
    const rl = await rateLimit(
      `upload:${session.user.id}`,
      isAdmin ? 60 : 10,
      600
    );
    if (!rl.success) {
      return NextResponse.json(
        { error: "Terlalu banyak permintaan upload. Silakan tunggu beberapa menit." },
        { status: 429 }
      );
    }

    const contentType = (request.headers.get("content-type") || "").toLowerCase();

    // 1. Mode Presigned Direct Upload untuk PDF Modul Admin (s/d 25 MB langsung ke Supabase, melewati limit 4,5 MB Vercel)
    if (contentType.includes("application/json")) {
      const body = (await request.json()) as {
        mode?: string;
        folder?: string;
        fileName?: string;
        fileSize?: number;
        headerHex?: string;
      };

      if (body.mode !== "presign-pdf" || body.folder !== "modules") {
        return NextResponse.json(
          { error: "Permintaan presign upload tidak valid." },
          { status: 400 },
        );
      }

      if (!isAdmin) {
        return NextResponse.json(
          { error: "Hanya Admin yang diizinkan mengunggah PDF modul." },
          { status: 403 },
        );
      }

      const signed = await createSignedModulePdfUploadUrl({
        fileName: String(body.fileName || "modul.pdf"),
        fileSize: Number(body.fileSize || 0),
        headerHex: String(body.headerHex || ""),
      });

      if (!signed) {
        // Mode development lokal tanpa SUPABASE_SERVICE_ROLE_KEY -> arahkan client memakai fallback FormData lokal
        return NextResponse.json({ mode: "fallback-form" });
      }

      return NextResponse.json({
        mode: "direct",
        signedUploadUrl: signed.signedUploadUrl,
        url: signed.storedUrl,
        fileName: signed.fileName,
      });
    }

    // 2. Mode Multipart FormData (Gambar maks 4 MB, atau fallback PDF lokal maks 25 MB)
    const formData = await request.formData();
    const file = formData.get("file");
    const rawFolder = String(formData.get("folder") || "modules").trim();

    if (!ALLOWED_FOLDERS.has(rawFolder)) {
      return NextResponse.json(
        { error: "Kategori folder upload tidak valid." },
        { status: 400 }
      );
    }

    const folder = rawFolder as "modules" | "banners" | "proofs";

    if (!(file instanceof File) || file.size <= 0) {
      return NextResponse.json(
        { error: "File tidak ditemukan dalam permintaan upload." },
        { status: 400 }
      );
    }

    // Hanya ADMIN yang boleh upload file modul & banner
    if ((folder === "modules" || folder === "banners") && !isAdmin) {
      return NextResponse.json(
        { error: "Hanya Admin yang diizinkan mengunggah file modul atau banner." },
        { status: 403 }
      );
    }

    const mimeLower = file.type.toLowerCase();
    const isPdf =
      folder === "modules" &&
      (mimeLower === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf"));

    if (isPdf) {
      if (file.size > MAX_PDF_UPLOAD_BYTES) {
        return NextResponse.json(
          { error: "Ukuran file PDF maksimal adalah 25 MB per file." },
          { status: 400 }
        );
      }
    } else {
      const allowedImageTypes = [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
        "image/gif",
      ];
      if (!allowedImageTypes.includes(mimeLower)) {
        return NextResponse.json(
          { error: "Format gambar harus berupa JPG, PNG, WEBP, atau GIF." },
          { status: 400 }
        );
      }
      if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
        return NextResponse.json(
          { error: "Ukuran gambar maksimal adalah 4 MB." },
          { status: 400 }
        );
      }
    }

    const result = await uploadFileToStorage(file, folder, {
      ownerUserId: dbUser.id,
    });

    return NextResponse.json({
      url: result.url,
      storage: result.storage,
      fileName: result.fileName,
    });
  } catch (error) {
    if (error instanceof StorageValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Gagal mengunggah file. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
