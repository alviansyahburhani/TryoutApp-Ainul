import { createReadStream } from "node:fs";
import { open, stat } from "node:fs/promises";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { PRO_SUBSCRIPTION_WHERE } from "@/lib/subscription-access";
import {
  createSignedStorageReadUrl,
  isTrustedStorageUrl,
  resolveExistingLocalUploadPath,
} from "@/lib/storage";

const MAX_RANGE_CHUNK_BYTES = 2 * 1024 * 1024; // 2 MB maks per chunk agar hemat RAM VPS

function createSafePdfStream(filePath: string): ReadableStream<Uint8Array> {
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
  request: Request,
  context: { params: Promise<{ chapterId: string }> },
) {
  const { chapterId } = await context.params;
  const resolveJson =
    new URL(request.url).searchParams.get("resolve") === "1";

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: "Sesi tidak valid. Silakan login kembali." },
      { status: 401 },
    );
  }

  const now = new Date();
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      role: true,
      isBanned: true,
      subscriptions: {
        where: {
          status: "ACTIVE",
          startsAt: { lte: now },
          endsAt: { gt: now },
          ...PRO_SUBSCRIPTION_WHERE,
        },
        select: { id: true },
        take: 1,
      },
    },
  });

  if (!dbUser || dbUser.isBanned) {
    return NextResponse.json(
      { error: "Akses ditolak. Akun tidak ditemukan atau diblokir." },
      { status: 403 },
    );
  }

  const isAdmin = dbUser.role === "ADMIN";
  const isPremium = isAdmin || dbUser.subscriptions.length > 0;

  const chapter = await prisma.moduleChapter.findUnique({
    where: { id: chapterId },
    include: {
      module: {
        include: {
          chapters: {
            where: isAdmin ? undefined : { isPublished: true },
            orderBy: { sortOrder: "asc" },
            select: { id: true },
          },
        },
      },
    },
  });

  if (
    !chapter ||
    !chapter.module ||
    (!isAdmin && (!chapter.module.isPublished || !chapter.isPublished))
  ) {
    return NextResponse.json(
      { error: "Materi bab tidak ditemukan." },
      { status: 404 },
    );
  }

  const idx = chapter.module.chapters.findIndex((c) => c.id === chapter.id);
  const displayOrder = idx >= 0 ? idx + 1 : Number.MAX_SAFE_INTEGER;
  const isLocked = !isPremium && displayOrder > chapter.module.freeChapterLimit;

  if (isLocked) {
    return NextResponse.json(
      { error: "Bab ini terkunci. Silakan upgrade ke paket Premium." },
      { status: 403 },
    );
  }

  if (!chapter.pdfUrl || !isTrustedStorageUrl(chapter.pdfUrl)) {
    return NextResponse.json(
      { error: "File PDF materi tidak tersedia." },
      { status: 404 },
    );
  }

  try {
    if (chapter.pdfUrl.startsWith("/uploads/")) {
      const fullPath = await resolveExistingLocalUploadPath(chapter.pdfUrl);
      if (!fullPath) {
        return NextResponse.json(
          { error: "File PDF materi tidak ditemukan di penyimpanan server." },
          { status: 404 },
        );
      }

      if (resolveJson) {
        return NextResponse.json(
          { url: `/api/modules/chapters/${chapterId}/pdf` },
          { headers: { "Cache-Control": "private, no-store" } },
        );
      }

      const fileStat = await stat(fullPath);
      const totalSize = fileStat.size;
      const rangeHeader = request.headers.get("range");

      // Dukungan HTTP Byte-Range (206 Partial Content) agar PDF.js menarik per 64 KB langsung dari disk VPS
      if (rangeHeader && rangeHeader.startsWith("bytes=")) {
        const [rawStart, rawEnd] = rangeHeader.replace(/^bytes=/, "").split("-");
        const start = Number.parseInt(rawStart || "0", 10);
        const parsedEnd = rawEnd ? Number.parseInt(rawEnd, 10) : totalSize - 1;

        if (
          !Number.isFinite(start) ||
          start < 0 ||
          start >= totalSize ||
          (rawEnd && (!Number.isFinite(parsedEnd) || parsedEnd < start))
        ) {
          return new NextResponse(null, {
            status: 416,
            headers: { "Content-Range": `bytes */${totalSize}` },
          });
        }

        const end = Math.min(
          totalSize - 1,
          parsedEnd,
          start + MAX_RANGE_CHUNK_BYTES - 1,
        );
        const chunkLength = end - start + 1;

        const handle = await open(fullPath, "r");
        try {
          const chunkBuffer = Buffer.allocUnsafe(chunkLength);
          const { bytesRead } = await handle.read(
            chunkBuffer,
            0,
            chunkLength,
            start,
          );
          const bodySlice = new Uint8Array(
            chunkBuffer.buffer,
            chunkBuffer.byteOffset,
            bytesRead,
          );

          return new NextResponse(bodySlice, {
            status: 206,
            headers: {
              "Content-Type": "application/pdf",
              "Content-Disposition": "inline",
              "Accept-Ranges": "bytes",
              "Content-Range": `bytes ${start}-${start + bytesRead - 1}/${totalSize}`,
              "Content-Length": String(bytesRead),
              "Cache-Control": "private, no-store",
              "X-Content-Type-Options": "nosniff",
            },
          });
        } finally {
          await handle.close();
        }
      }

      return new NextResponse(createSafePdfStream(fullPath), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": "inline",
          "Accept-Ranges": "bytes",
          "Content-Length": String(totalSize),
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    // Fallback untuk file lama yang masih menunjuk URL Supabase sebelum skrip migrasi dijalankan
    const signedReadUrl = await createSignedStorageReadUrl(chapter.pdfUrl, 300);
    if (!signedReadUrl) {
      return NextResponse.json(
        { error: "Gagal mengambil akses sementara file PDF materi." },
        { status: 502 },
      );
    }

    if (resolveJson) {
      return NextResponse.json(
        { url: signedReadUrl },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }

    return NextResponse.redirect(signedReadUrl, {
      status: 307,
      headers: {
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "File PDF materi tidak ditemukan." },
      { status: 404 },
    );
  }
}
