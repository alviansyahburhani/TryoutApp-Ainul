import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import {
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

    // Validasi ukuran maksimal 25 MB per file PDF/Gambar
    const MAX_BYTES = 25 * 1024 * 1024;
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Ukuran file maksimal adalah 25 MB per file." },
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

    // Khusus lampiran chat / bukti bayar ("proofs") dan banner, batasi format gambar & ukuran
    if (folder === "proofs" || folder === "banners") {
      const allowedImageTypes = [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
        "image/gif",
      ];
      if (!allowedImageTypes.includes(file.type.toLowerCase())) {
        return NextResponse.json(
          { error: "Format gambar harus berupa JPG, PNG, WEBP, atau GIF." },
          { status: 400 }
        );
      }
      if (folder === "proofs") {
        const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
        if (file.size > MAX_IMAGE_BYTES) {
          return NextResponse.json(
            { error: "Ukuran gambar maksimal adalah 10 MB." },
            { status: 400 }
          );
        }
      }
    }

    const result = await uploadFileToStorage(file, folder);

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
