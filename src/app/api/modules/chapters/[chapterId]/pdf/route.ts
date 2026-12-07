import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  createSignedStorageReadUrl,
  isTrustedStorageUrl,
} from "@/lib/storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ chapterId: string }> },
) {
  const { chapterId } = await context.params;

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
      const safeRelPath = chapter.pdfUrl.replace(/^\/+/, "");
      const fullPath = path.join(process.cwd(), "public", safeRelPath);
      const buffer = await readFile(fullPath);

      return new NextResponse(new Uint8Array(buffer), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": "inline",
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    // Untuk file PDF di Supabase Storage, arahkan ke Signed Read URL berumur 60 detik
    // agar PDF besar (s/d 25 MB) dapat di-stream langsung ke pdf.js tanpa terkena batas response 4,5 MB Vercel
    const signedReadUrl = await createSignedStorageReadUrl(chapter.pdfUrl, 60);
    if (!signedReadUrl) {
      return NextResponse.json(
        { error: "Gagal mengambil akses sementara file PDF materi." },
        { status: 502 },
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
