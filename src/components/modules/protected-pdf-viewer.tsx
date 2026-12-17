"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import Link from "next/link";
import { BrandLoadingOverlay } from "@/components/brand-loading-overlay";
import type { ReaderChapterItem } from "@/components/modules/module-reader";

interface PdfPageCanvasProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  pdfDoc: any;
  pageNumber: number;
  globalPageNumber: number;
  zoom: number;
  scrollRootRef: RefObject<HTMLDivElement | null>;
  onInView: (globalPage: number) => void;
}

function PdfPageCanvas({
  pdfDoc,
  pageNumber,
  globalPageNumber,
  zoom,
  scrollRootRef,
  onInView,
}: PdfPageCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [renderedZoom, setRenderedZoom] = useState<number | null>(null);
  const rendered = renderedZoom === zoom;
  // Render langsung 2 halaman pertama tanpa menunggu observer; halaman berikutnya lazy-load saat mendekati layar
  const [isNearViewport, setIsNearViewport] = useState(
    () => globalPageNumber <= 2,
  );

  // Deteksi nomor halaman aktif & pre-load halaman yang berjarak <= 900px dari area baca
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const activePageObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.4) {
            onInView(globalPageNumber);
          }
        }
      },
      { root: scrollRootRef.current, threshold: [0.4, 0.7] },
    );

    const preloadObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setIsNearViewport(entry.isIntersecting);
        }
      },
      { root: scrollRootRef.current, rootMargin: "900px 0px" },
    );

    activePageObserver.observe(el);
    preloadObserver.observe(el);
    return () => {
      activePageObserver.disconnect();
      preloadObserver.disconnect();
    };
  }, [globalPageNumber, onInView, scrollRootRef]);

  // Render halaman PDF ke <canvas> hanya ketika dekat viewport (anti-save & sangat ringan untuk modul ratusan halaman)
  useEffect(() => {
    if (!isNearViewport && globalPageNumber > 2) return;
    if (rendered) return;

    let cancelled = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let renderTask: any = null;

    async function renderPage() {
      if (!pdfDoc || !canvasRef.current) return;
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled || !canvasRef.current) return;

        const dpr =
          typeof window !== "undefined"
            ? Math.min(window.devicePixelRatio || 1, 2)
            : 1.5;
        const baseScale = 1.35 * zoom;
        const viewport = page.getViewport({ scale: baseScale * dpr });

        const canvas = canvasRef.current;
        const context = canvas.getContext("2d");
        if (!context) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.width = `${Math.round(viewport.width / dpr)}px`;
        canvas.style.height = "auto";

        renderTask = page.render({
          canvasContext: context,
          viewport,
        });

        await renderTask.promise;
        if (!cancelled) {
          setRenderedZoom(zoom);
        }
      } catch {
        // Ignore cancelled render task
      }
    }

    renderPage();

    return () => {
      cancelled = true;
      if (renderTask && typeof renderTask.cancel === "function") {
        try {
          renderTask.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [pdfDoc, pageNumber, globalPageNumber, zoom, isNearViewport, rendered]);

  return (
    <div
      ref={containerRef}
      data-global-page={globalPageNumber}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative my-3 flex select-none sm:my-4 ${
        zoom > 1 ? "w-max min-w-full justify-center" : "mx-auto justify-center"
      }`}
    >
      <div className="relative max-w-full overflow-hidden rounded-lg border border-slate-300/90 bg-white shadow-md">
        {!rendered && (
          <div className="flex aspect-[1/1.414] w-[540px] max-w-full items-center justify-center bg-white">
            <BrandLoadingOverlay
              inline
              size="sm"
              label={`Memuat Halaman ${globalPageNumber}...`}
            />
          </div>
        )}
        <canvas
          ref={canvasRef}
          onContextMenu={(e) => e.preventDefault()}
          onDragStart={(e) => e.preventDefault()}
          className={`block h-auto pointer-events-none select-none ${
            rendered ? "" : "hidden"
          } ${zoom > 1 ? "max-w-none" : "max-w-full"}`}
        />
        {/* Lapisan transparan anti-drag & anti-save gambar */}
        <div
          aria-hidden="true"
          onContextMenu={(e) => e.preventDefault()}
          className="absolute inset-0 z-10"
        />
      </div>
    </div>
  );
}

/**
 * Kanvas Siluet Dokumen Blur Palsu (100% Inspect-Element Proof!)
 * Karena server sama sekali TIDAK mengirim pdfUrl maupun isi teks untuk bab yang terkunci,
 * komponen ini menggambar siluet dokumen kabur di atas <canvas> sebagai latar belakang Paywall.
 * Jika peserta menghapus elemen paywall atau menghapus CSS blur di Inspect Element,
 * tidak ada data PDF/teks asli sama sekali di dalam DOM maupun Network!
 */
function InspectProofLockedChapterSheet({
  chapter,
  freeChapterLimit,
  isFirstLockedChapter,
}: {
  chapter: ReaderChapterItem;
  freeChapterLimit: number;
  isFirstLockedChapter: boolean;
}) {
  const decoyCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = decoyCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = 680;
    const h = 880;
    canvas.width = w;
    canvas.height = h;

    // Latar kertas putih
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);

    // Gambar blok-blok siluet paragraf & diagram palsu langsung di pixel canvas
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(64, 58, 220, 18);

    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(64, 92, 430, 26);

    // Paragraf siluet 1
    const lineWidths = [550, 530, 545, 490, 552, 510, 410];
    ctx.fillStyle = "#cbd5e1";
    lineWidths.forEach((lw, idx) => {
      ctx.fillRect(64, 150 + idx * 24, lw, 11);
    });

    // Kotak diagram/tabel siluet di tengah halaman
    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(64, 340, 552, 180);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.strokeRect(64, 340, 552, 180);

    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(96, 372, 180, 115);
    ctx.fillRect(305, 375, 275, 14);
    ctx.fillRect(305, 405, 245, 12);
    ctx.fillRect(305, 432, 260, 12);
    ctx.fillRect(305, 460, 190, 12);

    // Paragraf siluet 2
    const bottomLines = [548, 525, 540, 512, 550, 480, 530, 360];
    ctx.fillStyle = "#cbd5e1";
    bottomLines.forEach((lw, idx) => {
      ctx.fillRect(64, 555 + idx * 24, lw, 11);
    });
  }, []);

  return (
    <div className="relative mx-auto my-6 flex max-w-[680px] flex-col items-center select-none">
      {/* Pembatas Bab Terkunci */}
      <div className="mb-3 flex w-full items-center justify-between rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-2.5 text-amber-950 shadow-2xs">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-amber-200/80 px-2 py-0.5 text-[10px] font-extrabold uppercase">
            Bab {chapter.sortOrder} • Terkunci
          </span>
          <span className="text-xs font-extrabold">{chapter.title}</span>
        </div>
        <span className="text-[11px] font-bold text-amber-800">
          Khusus Member Pro
        </span>
      </div>

      {/* Lembar Kertas PDF Siluet yang Diblur + Kartu Paywall Scribd di Atasnya */}
      <div className="relative w-full overflow-hidden rounded-xl border border-slate-300 bg-white shadow-lg">
        {/* Canvas Siluet (Pixel-blurred + CSS blur, tanpa data PDF asli) */}
        <canvas
          ref={decoyCanvasRef}
          aria-hidden="true"
          className="block h-auto w-full blur-[6px] pointer-events-none select-none"
        />

        {/* Overlay Gradasi + Kartu Paywall */}
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-gradient-to-b from-white/55 via-white/85 to-white/95 p-6 text-center backdrop-blur-[2px]">
          <div className="mx-auto max-w-md rounded-3xl border border-slate-200/90 bg-white p-6 shadow-2xl sm:p-8">
            <div
              aria-hidden="true"
              className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#072c4d] text-amber-300 shadow-md"
            >
              <svg className="h-7 w-7" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 8V6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9z" />
              </svg>
            </div>

            <span className="mt-3.5 inline-block rounded-full bg-amber-100 px-3 py-1 text-[10px] font-extrabold tracking-wide text-amber-900 uppercase">
              {isFirstLockedChapter
                ? "Batas Bab Gratis Tercapai"
                : `Materi Premium Bab ${chapter.sortOrder}`}
            </span>

            <h3 className="mt-2.5 text-lg font-extrabold text-slate-900 sm:text-xl">
              Buka {chapter.title}
            </h3>

            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Anda telah menyelesaikan bacaan gratis hingga{" "}
              <strong>Bab {freeChapterLimit}</strong>. Upgrade ke paket{" "}
              <strong>Pro / Premium</strong> untuk membuka halaman penuh{" "}
              <strong>Bab {chapter.sortOrder}</strong> beserta seluruh modul dan
              simulasi tryout tanpa batas.
            </p>

            <div className="mt-5 flex flex-col items-center justify-center gap-2.5">
              <Link
                href="/dashboard/billing"
                className="flex h-11 w-full items-center justify-center rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-6 text-xs font-extrabold text-[#04182b] shadow-md transition hover:brightness-105"
              >
                Upgrade ke Paket Pro Sekarang
              </Link>
              <Link
                href="/dashboard/chat"
                className="flex h-10 w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
              >
                Sudah Bayar? Konfirmasi ke Admin
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Memastikan script PDF.js dimuat satu kali di browser
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let pdfJsPromise: Promise<any> | null = null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function loadPdfJs(): Promise<any> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Browser only"));
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const win = window as any;
  if (win.pdfjsLib) {
    return Promise.resolve(win.pdfjsLib);
  }
  if (pdfJsPromise) return pdfJsPromise;

  pdfJsPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    script.async = true;
    script.onload = () => {
      if (win.pdfjsLib) {
        win.pdfjsLib.GlobalWorkerOptions.workerSrc =
          "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        resolve(win.pdfjsLib);
      } else {
        reject(new Error("Gagal memuat pustaka pembaca PDF."));
      }
    };
    script.onerror = () =>
      reject(new Error("Gagal memuat pembaca PDF. Periksa koneksi internet."));
    document.head.appendChild(script);
  });

  return pdfJsPromise;
}

async function resolveDirectPdfUrl(pdfEndpointUrl: string): Promise<string> {
  try {
    const sep = pdfEndpointUrl.includes("?") ? "&" : "?";
    const res = await fetch(`${pdfEndpointUrl}${sep}resolve=1`, {
      cache: "no-store",
      credentials: "same-origin",
    });
    if (!res.ok) return pdfEndpointUrl;
    const data = (await res.json()) as { url?: string };
    return typeof data.url === "string" && data.url ? data.url : pdfEndpointUrl;
  } catch {
    return pdfEndpointUrl;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function openStreamingPdfDoc(pdfjsLib: any, pdfEndpointUrl: string, preResolvedUrl?: Promise<string>) {
  const directUrl = preResolvedUrl
    ? await preResolvedUrl
    : await resolveDirectPdfUrl(pdfEndpointUrl);

  try {
    const task = pdfjsLib.getDocument({
      url: directUrl,
      rangeChunkSize: 65536,
      disableAutoFetch: true,
      disableStream: false,
    });
    return await task.promise;
  } catch {
    if (directUrl !== pdfEndpointUrl) {
      return await pdfjsLib.getDocument(pdfEndpointUrl).promise;
    }
    throw new Error("Gagal membuka berkas PDF bab.");
  }
}

interface LoadedChapterDoc {
  chapter: ReaderChapterItem;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  pdfDoc: any | null;
  numPages: number;
  isChapterLoading: boolean;
}

export function ProtectedPdfViewer({
  chapters,
  freeChapterLimit,
  moduleTitle,
  isAdmin,
  onDeleteChapter,
}: {
  chapters: ReaderChapterItem[];
  freeChapterLimit: number;
  moduleTitle: string;
  isAdmin?: boolean;
  onDeleteChapter?: (chapterId: string) => void;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const [chapterDocs, setChapterDocs] = useState<LoadedChapterDoc[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Blokir shortcut Ctrl+S (Save) & Ctrl+P (Print)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        (e.key === "s" || e.key === "S" || e.key === "p" || e.key === "P")
      ) {
        e.preventDefault();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Pantau status Fullscreen
  useEffect(() => {
    function onFsChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Hitung nomor halaman gabungan secara dinamis seiring bab selesai dimuat
  const { itemsWithOffsets, totalUnlockedPages } = useMemo(() => {
    const acc = chapterDocs.reduce<{
      nextPage: number;
      items: Array<LoadedChapterDoc & { startGlobalPage: number }>;
    }>(
      (state, item) => {
        const startGlobalPage = state.nextPage;
        const addedPages =
          !item.chapter.isLocked && !item.isChapterLoading
            ? Math.max(1, item.numPages)
            : 0;
        return {
          nextPage: state.nextPage + addedPages,
          items: [...state.items, { ...item, startGlobalPage }],
        };
      },
      { nextPage: 1, items: [] },
    );

    return {
      itemsWithOffsets: acc.items,
      totalUnlockedPages: Math.max(1, acc.nextPage - 1),
    };
  }, [chapterDocs]);

  // Muat Bab 1 seketika (paralel dengan PDF.js), lalu muat Bab 2..N di latar belakang tanpa menahan layar baca
  useEffect(() => {
    let active = true;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const openedDocs: any[] = [];

    async function loadChaptersProgressively() {
      await Promise.resolve();
      if (!active) return;

      const initialSlots: LoadedChapterDoc[] = chapters.map((ch) => ({
        chapter: ch,
        pdfDoc: null,
        numPages: ch.isLocked ? 0 : 1,
        isChapterLoading: !ch.isLocked && Boolean(ch.pdfUrl),
      }));

      const unlockedPdfIndices = chapters
        .map((ch, idx) => (!ch.isLocked && ch.pdfUrl ? idx : -1))
        .filter((idx) => idx >= 0);

      setChapterDocs(initialSlots);
      setCurrentPage(1);
      setError("");

      if (unlockedPdfIndices.length === 0) {
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const firstIdx = unlockedPdfIndices[0]!;
        const firstPdfUrl = chapters[firstIdx]!.pdfUrl!;

        // Jalankan unduhan script PDF.js & pengambilan Signed URL Bab pertama secara BERSAMAAN
        const firstUrlPromise = resolveDirectPdfUrl(firstPdfUrl);
        const pdfjsLib = await loadPdfJs();

        // 1. Prioritaskan Bab terbuka pertama -> langsung tampilkan begitu siap!
        try {
          const firstDoc = await openStreamingPdfDoc(
            pdfjsLib,
            firstPdfUrl,
            firstUrlPromise,
          );
          if (!active) {
            firstDoc?.destroy?.();
            return;
          }
          openedDocs.push(firstDoc);
          const count = firstDoc.numPages || 1;
          setChapterDocs((prev) =>
            prev.map((slot, i) =>
              i === firstIdx
                ? {
                    ...slot,
                    pdfDoc: firstDoc,
                    numPages: count,
                    isChapterLoading: false,
                  }
                : slot,
            ),
          );
        } catch {
          if (!active) return;
          setChapterDocs((prev) =>
            prev.map((slot, i) =>
              i === firstIdx ? { ...slot, isChapterLoading: false } : slot,
            ),
          );
        }

        if (!active) return;
        // Buka layar baca SEKARANG tanpa menunggu Bab 2, 3, dst.!
        setLoading(false);

        // 2. Muat sisa bab (Bab 2..N) secara bertahap di latar belakang (2 bab paralel)
        const remainingIndices = unlockedPdfIndices.slice(1);
        const CONCURRENCY = 2;

        for (let offset = 0; offset < remainingIndices.length; offset += CONCURRENCY) {
          if (!active) return;
          const batch = remainingIndices.slice(offset, offset + CONCURRENCY);

          await Promise.all(
            batch.map(async (chapterIdx) => {
              const url = chapters[chapterIdx]!.pdfUrl!;
              try {
                const doc = await openStreamingPdfDoc(pdfjsLib, url);
                if (!active) {
                  doc?.destroy?.();
                  return;
                }
                openedDocs.push(doc);
                const count = doc.numPages || 1;
                setChapterDocs((prev) =>
                  prev.map((slot, i) =>
                    i === chapterIdx
                      ? {
                          ...slot,
                          pdfDoc: doc,
                          numPages: count,
                          isChapterLoading: false,
                        }
                      : slot,
                  ),
                );
              } catch {
                if (!active) return;
                setChapterDocs((prev) =>
                  prev.map((slot, i) =>
                    i === chapterIdx
                      ? { ...slot, isChapterLoading: false }
                      : slot,
                  ),
                );
              }
            }),
          );
        }
      } catch (err) {
        if (!active) return;
        setLoading(false);
        setError(
          err instanceof Error ? err.message : "Gagal memuat dokumen modul.",
        );
      }
    }

    loadChaptersProgressively();

    return () => {
      active = false;
      for (const d of openedDocs) {
        try {
          d?.destroy?.();
        } catch {
          // ignore
        }
      }
    };
  }, [chapters]);

  function scrollToGlobalPage(targetPage: number) {
    const safePage = Math.max(1, Math.min(totalUnlockedPages || 1, targetPage));
    setCurrentPage(safePage);
    const container = scrollAreaRef.current;
    if (!container) return;
    const pageEl = container.querySelector(
      `[data-global-page="${safePage}"]`,
    ) as HTMLElement | null;
    if (pageEl) {
      pageEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function toggleFullscreen() {
    if (!wrapperRef.current) return;
    if (!document.fullscreenElement) {
      wrapperRef.current.requestFullscreen().catch(() => { });
    } else {
      document.exitFullscreen().catch(() => { });
    }
  }

  const firstLockedSortOrder =
    chapters.find((c) => c.isLocked)?.sortOrder ?? -1;

  return (
    <div
      ref={wrapperRef}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={`Pembaca modul terproteksi: ${moduleTitle}`}
      className="relative flex flex-col-reverse overflow-hidden rounded-2xl border border-slate-200 bg-[#eef1f6] shadow-inner select-none md:flex-row"
    >
      {/* ==================== RAIL KONTROL (BAWAH DI MOBILE, KIRI DI DESKTOP) ==================== */}
      <div className="z-20 flex w-full shrink-0 flex-row items-center justify-between border-t border-slate-200/90 bg-white px-3 py-2.5 shadow-xs md:w-14 md:flex-col md:border-t-0 md:border-r md:px-0 md:py-4">
        {/* Ikon Proteksi Anti-Download */}
        <div
          title="Dokumen Terproteksi (Anti-Download)"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[#072c4d] md:h-9 md:w-9"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z" />
          </svg>
        </div>

        {/* Navigasi Halaman (Horizontal di Mobile, Vertikal di Desktop) */}
        <div className="flex flex-row items-center gap-1.5 md:flex-col md:gap-2">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => scrollToGlobalPage(currentPage - 1)}
            title="Halaman Sebelumnya"
            aria-label="Halaman Sebelumnya"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M18 15l-6-6-6 6"
              />
            </svg>
          </button>

          <div className="flex flex-row items-center gap-1 md:flex-col md:gap-1.5">
            <div
              title={`Halaman ${currentPage} dari ${totalUnlockedPages || 1}`}
              className="flex h-8 min-w-8 items-center justify-center rounded-lg border border-slate-300 bg-white px-1.5 text-xs font-extrabold text-slate-900 shadow-2xs"
            >
              {currentPage}
            </div>

            <span className="text-[11px] font-bold text-slate-500">
              <span className="md:hidden">/ </span>
              {totalUnlockedPages || "-"}
            </span>
          </div>

          <button
            type="button"
            disabled={currentPage >= totalUnlockedPages}
            onClick={() => scrollToGlobalPage(currentPage + 1)}
            title="Halaman Berikutnya"
            aria-label="Halaman Berikutnya"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 9l6 6 6-6"
              />
            </svg>
          </button>
        </div>

        {/* Kontrol Zoom In / Zoom Out / Reset (Horizontal di Mobile, Vertikal di Desktop) */}
        <div className="flex flex-row items-center gap-1 md:flex-col md:gap-2">
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))
            }
            title="Perkecil Tampilan"
            aria-label="Perkecil Tampilan"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" d="M20 20l-3.5-3.5M8 11h6" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => setZoom(1)}
            title="Ukuran Normal (100%)"
            className="rounded-md px-1 py-0.5 text-[10px] font-extrabold text-[#072c4d] hover:bg-sky-50"
          >
            {Math.round(zoom * 100)}%
          </button>

          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.min(1.75, Number((z + 0.15).toFixed(2))))
            }
            title="Perbesar Tampilan"
            aria-label="Perbesar Tampilan"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <circle cx="11" cy="11" r="7" />
              <path
                strokeLinecap="round"
                d="M20 20l-3.5-3.5M11 8v6M8 11h6"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* ==================== AREA BACA MENYAMBUNG KE BAWAH (CONTINUOUS SCROLL) ==================== */}
      <div className="relative min-w-0 flex-1">
        {/* Tombol Layar Penuh di Pojok Kanan Atas (Persis Scribd) */}
        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh"}
          aria-label={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh"}
          className="absolute top-3 right-3 z-30 flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-slate-700 shadow-sm backdrop-blur-xs transition hover:bg-white hover:text-[#072c4d] sm:right-5"
        >
          {isFullscreen ? (
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 9H4V4m11 5h5V4M9 15H4v5m11-5h5v5"
              />
            </svg>
          ) : (
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 9V4h5m11 5V4h-5M4 15v5h5m11-5v5h-5"
              />
            </svg>
          )}
        </button>

        {/* Scroll Container Seluruh Bab */}
        <div
          ref={scrollAreaRef}
          className={`overflow-auto px-2 py-3 sm:px-6 sm:py-5 md:px-8 ${
            isFullscreen ? "h-[calc(100vh-54px)] md:h-screen" : "h-[70vh] sm:h-[780px]"
          }`}
        >
          {loading && (
            <div className="flex h-96 flex-col items-center justify-center text-center">
              <BrandLoadingOverlay
                inline
                size="sm"
                label="Menyiapkan halaman pertama modul..."
              />
            </div>
          )}

          {error && (
            <div className="mx-auto my-16 max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-xs">
              <p className="text-xs font-bold text-red-700">{error}</p>
            </div>
          )}

          {!loading &&
            !error &&
            itemsWithOffsets.map((item) => {
              const {
                chapter,
                pdfDoc,
                numPages,
                startGlobalPage,
                isChapterLoading,
              } = item;

              // 1. JIKA BAB TERKUNCI (DI ATAS BATAS GRATIS) -> TAMPILKAN LEMBAR BLUR INSPECT-PROOF
              if (chapter.isLocked) {
                return (
                  <InspectProofLockedChapterSheet
                    key={chapter.id}
                    chapter={chapter}
                    freeChapterLimit={freeChapterLimit}
                    isFirstLockedChapter={
                      chapter.sortOrder === firstLockedSortOrder
                    }
                  />
                );
              }

              // 2. JIKA BAB TERBUKA -> TAMPILKAN PEMBATAS BAB TIPIS + SELURUH HALAMAN PDF BAB TERSEBUT
              return (
                <div key={chapter.id} className="mx-auto max-w-[760px]">
                  {/* Pita Penanda Bab (Tipis & Menyatu di Atas Lembar Bab) */}
                  <div className="mx-auto mt-4 mb-2 flex max-w-[680px] flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 shadow-2xs">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-[#072c4d] px-2.5 py-0.5 text-[10px] font-extrabold text-white uppercase">
                        Bab {chapter.sortOrder}
                      </span>
                      <h2 className="text-xs font-extrabold text-slate-900 sm:text-sm">
                        {chapter.title}
                      </h2>
                    </div>

                    {isAdmin && onDeleteChapter && (
                      <button
                        type="button"
                        onClick={() => onDeleteChapter(chapter.id)}
                        className="cursor-pointer rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 hover:bg-red-100"
                      >
                        Hapus Bab {chapter.sortOrder}
                      </button>
                    )}
                  </div>

                  {/* Render halaman PDF secara lazy saat mendekati viewport */}
                  {isChapterLoading ? (
                    <div className="mx-auto my-4 flex h-64 max-w-[680px] items-center justify-center rounded-xl border border-slate-300 bg-white shadow-sm">
                      <BrandLoadingOverlay
                        inline
                        size="sm"
                        label={`Memuat Bab ${chapter.sortOrder}...`}
                      />
                    </div>
                  ) : pdfDoc ? (
                    Array.from({ length: numPages }, (_, index) => (
                      <PdfPageCanvas
                        key={`${chapter.id}-p-${index + 1}`}
                        pdfDoc={pdfDoc}
                        pageNumber={index + 1}
                        globalPageNumber={startGlobalPage + index}
                        zoom={zoom}
                        scrollRootRef={scrollAreaRef}
                        onInView={setCurrentPage}
                      />
                    ))
                  ) : (
                    /* Fallback apabila bab lama berupa teks (bukan PDF) */
                    <div
                      data-global-page={startGlobalPage}
                      className="mx-auto my-4 max-w-[680px] rounded-xl border border-slate-300 bg-white p-8 shadow-md"
                    >
                      <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800">
                        {chapter.body}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
