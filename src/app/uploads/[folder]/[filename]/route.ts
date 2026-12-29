import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  fetchPrivateSupabaseProofBuffer,
  isProofUrlStampedForUser,
  resolveExistingLocalUploadPath,
} from "@/lib/storage";

const ALLOWED_FOLDERS = new Set(["banners", "modules", "proofs"]);

const IMAGE_MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

function createSafeImageStream(filePath: string): ReadableStream<Uint8Array> {
  let fileStream: ReturnType<typeof createReadStream> | null = null;
  return new ReadableStream<Uint8Array>({
    start(controller) {
      fileStream = createReadStream(filePath);
      fileStream.on("data", (chunk: Buffer | string) => {
        const bytes =
          typeof chunk === "string"
            ? new Uint8Array(Buffer.from(chunk))
            : new Uint8Array(chunk);
        controller.enqueue(bytes);
      });
      fileStream.on("end", () => controller.close());
      fileStream.on("error", (err) => controller.error(err));
    },
    cancel() {
      fileStream?.destroy();
    },
  });
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ folder: string; filename: string }> },
) {
  const { folder, filename } = await context.params;

  if (
    !ALLOWED_FOLDERS.has(folder) ||
    !filename ||
    !/^[a-zA-Z0-9._-]+$/.test(filename) ||
    filename.includes("..")
  ) {
    return new NextResponse("Not Found", { status: 404 });
  }

  // Blokir keras akses langsung ke dokumen PDF modul (wajib melewati guard /api/modules/chapters/[id]/pdf)
  const ext = path.extname(filename).toLowerCase();
  const mimeType = IMAGE_MIME_BY_EXT[ext];
  if (!mimeType) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const relativeUrl = `/uploads/${folder}/${filename}`;

  // Bukti bayar / bukti syarat / lampiran chat hanya boleh dilihat oleh pemilik asli atau ADMIN aktif (tidak diblokir)
  if (folder === "proofs") {
    const session = await auth();
    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, role: true, isBanned: true },
    });

    if (!dbUser || dbUser.isBanned) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    if (dbUser.role !== "ADMIN") {
      const isDirectUploader = isProofUrlStampedForUser(dbUser.id, relativeUrl);

      if (!isDirectUploader) {
        const [ownedOrder, ownedChatMsg] = await Promise.all([
          prisma.order.findFirst({
            where: { userId: dbUser.id, proofUrl: relativeUrl },
            select: { id: true },
          }),
          prisma.message.findFirst({
            where: {
              attachmentUrl: relativeUrl,
              conversation: { userId: dbUser.id },
            },
            select: { id: true },
          }),
        ]);

        if (!ownedOrder && !ownedChatMsg) {
          return new NextResponse("Forbidden", { status: 403 });
        }
      }
    }
  }

  const cacheHeader =
    folder === "proofs"
      ? "private, no-store, max-age=0"
      : "public, max-age=31536000, immutable";

  const fullPath = await resolveExistingLocalUploadPath(relativeUrl);
  if (!fullPath) {
    if (folder === "proofs") {
      const privateBuf = await fetchPrivateSupabaseProofBuffer(filename);
      if (privateBuf) {
        return new NextResponse(new Uint8Array(privateBuf), {
          status: 200,
          headers: {
            "Content-Type": mimeType,
            "Content-Length": String(privateBuf.byteLength),
            "Content-Disposition": "inline",
            "Cache-Control": cacheHeader,
            "X-Content-Type-Options": "nosniff",
          },
        });
      }
    }
    return new NextResponse("Not Found", { status: 404 });
  }

  try {
    const fileStat = await stat(fullPath);
    if (!fileStat.isFile()) {
      return new NextResponse("Not Found", { status: 404 });
    }

    return new NextResponse(createSafeImageStream(fullPath), {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Content-Length": String(fileStat.size),
        "Content-Disposition": "inline",
        "Cache-Control": cacheHeader,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Not Found", { status: 404 });
  }
}
