import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { uploadFileToStorage } from "@/lib/storage";

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json(
        { error: "Sesi tidak valid. Silakan login kembali." },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const rawFolder = String(formData.get("folder") || "modules");

    if (!(file instanceof File)) {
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

    const folder =
      rawFolder === "banners" || rawFolder === "proofs" ? rawFolder : "modules";

    // Hanya ADMIN yang boleh upload file modul & banner
    if ((folder === "modules" || folder === "banners") && session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Hanya Admin yang diizinkan mengunggah file modul atau banner." },
        { status: 403 }
      );
    }

    // Khusus lampiran chat / bukti bayar ("proofs"), pastikan formatnya gambar yang aman
    if (folder === "proofs") {
      const allowedImageTypes = [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
        "image/gif",
      ];
      if (!allowedImageTypes.includes(file.type.toLowerCase())) {
        return NextResponse.json(
          { error: "Format lampiran harus berupa gambar (JPG, PNG, WEBP, atau GIF)." },
          { status: 400 }
        );
      }
      const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
      if (file.size > MAX_IMAGE_BYTES) {
        return NextResponse.json(
          { error: "Ukuran gambar maksimal adalah 10 MB." },
          { status: 400 }
        );
      }
    }

    const result = await uploadFileToStorage(file, folder);

    return NextResponse.json({
      url: result.url,
      storage: result.storage,
      fileName: result.fileName,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Gagal mengunggah file. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
