"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import type {
  LandingGalleryConfigData,
  LandingGalleryPhoto,
} from "@/app/actions/landing-actions";

interface GalleryInteractiveShowcaseProps {
  heading: string;
  description: string;
  photos: LandingGalleryPhoto[];
  compact?: boolean;
}

export function GalleryInteractiveShowcase({
  heading,
  description,
  photos,
  compact = false,
}: GalleryInteractiveShowcaseProps) {
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});
  const validPhotos = photos.filter(
    (p) => Boolean(p.imageUrl?.trim()) && !failedIds[p.id]
  );
  const totalItems = validPhotos.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const trackRef = useRef<HTMLDivElement>(null);
  const firstCardRef = useRef<HTMLDivElement>(null);
  const touchStartXRef = useRef<number | null>(null);

  const safeIndex = totalItems > 0 ? Math.min(activeIndex, totalItems - 1) : 0;

  const syncTrackPosition = useCallback(
    (targetIndex: number, immediate = false) => {
      const track = trackRef.current;
      const card = firstCardRef.current;
      if (!track || !card) return;

      const gapPx = compact ? 16 : 22;
      const stepPx = card.offsetWidth + gapPx;
      const targetX = -(targetIndex * stepPx);

      if (immediate) {
        gsap.set(track, { x: targetX });
      } else {
        gsap.to(track, {
          x: targetX,
          duration: 0.72,
          ease: "power3.out",
          overwrite: "auto",
        });
      }
    },
    [compact]
  );

  useEffect(() => {
    if (totalItems === 0) return;
    syncTrackPosition(safeIndex, false);
  }, [safeIndex, totalItems, syncTrackPosition]);

  useEffect(() => {
    if (totalItems === 0) return;
    const onResize = () => syncTrackPosition(safeIndex, true);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [safeIndex, totalItems, syncTrackPosition]);

  useEffect(() => {
    if (isPaused || lightboxUrl || totalItems <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % totalItems);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isPaused, lightboxUrl, totalItems]);

  useEffect(() => {
    if (!lightboxUrl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxUrl(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxUrl]);

  const goPrev = () => {
    if (totalItems <= 1) return;
    setActiveIndex((prev) => (prev - 1 + totalItems) % totalItems);
  };

  const goNext = () => {
    if (totalItems <= 1) return;
    setActiveIndex((prev) => (prev + 1) % totalItems);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const deltaX = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(deltaX) < 36) return;
    if (deltaX < 0) goNext();
    else goPrev();
  };

  return (
    <>
      <div
        className={`grid grid-cols-1 items-center gap-10 lg:grid-cols-12 ${
          compact ? "lg:gap-7" : "lg:gap-10"
        }`}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {/* Kolom Kiri: Judul & Deskripsi */}
        <div className="lg:col-span-4">
          <h2
            className={`font-extrabold leading-[1.14] tracking-tight text-[#072c4d] ${
              compact
                ? "text-2xl sm:text-[28px]"
                : "text-[30px] sm:text-[36px] lg:text-[40px]"
            }`}
          >
            {heading}
          </h2>

          <p
            className={`mt-4 leading-relaxed text-slate-600 ${
              compact ? "text-[13.5px]" : "text-[14.5px] sm:text-[15.5px]"
            }`}
          >
            {description}
          </p>

          {totalItems > 1 && (
            <div className="mt-7 flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Foto sebelumnya"
                className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-slate-300/90 bg-white/80 text-[#072c4d] transition-all duration-200 hover:border-[#072c4d] hover:bg-[#072c4d] hover:text-white active:scale-95"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m12.5 5-5 5 5 5" />
                </svg>
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Foto berikutnya"
                className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-slate-300/90 bg-white/80 text-[#072c4d] transition-all duration-200 hover:border-[#072c4d] hover:bg-[#072c4d] hover:text-white active:scale-95"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m7.5 5 5 5-5 5" />
                </svg>
              </button>
            </div>
          )}
        </div>

        {/* Kolom Kanan: Data Asli API atau Fallback Kotak "Belum ada galeri yang dimiliki" */}
        <div className="min-w-0 lg:col-span-8">
          {totalItems === 0 ? (
            <div
              className={`flex w-full flex-col items-center justify-center rounded-[22px] border border-dashed border-[#072c4d]/20 bg-white/75 px-6 text-center shadow-[0_10px_30px_-18px_rgba(7,44,77,0.18)] ${
                compact ? "min-h-[225px] py-10" : "min-h-[320px] py-14"
              }`}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#072c4d]/[0.07] text-[#072c4d]/75">
                <svg
                  className="h-6 w-6"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="3" width="18" height="18" rx="3" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <path d="m21 15-5-5L5 21" />
                </svg>
              </div>
              <p className="mt-3.5 text-[15px] font-bold tracking-tight text-[#072c4d]">
                Belum ada galeri yang dimiliki
              </p>
            </div>
          ) : (
            <>
              <div
                className="overflow-hidden py-1"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >
                <div
                  ref={trackRef}
                  className={`flex will-change-transform ${
                    compact ? "gap-4" : "gap-[22px]"
                  }`}
                >
                  {validPhotos.map((photo, index) => {
                    const isActive = index === safeIndex;
                    return (
                      <div
                        key={photo.id}
                        ref={index === 0 ? firstCardRef : undefined}
                        onClick={() => {
                          if (!compact) {
                            setLightboxUrl(photo.imageUrl);
                          } else {
                            setActiveIndex(index);
                          }
                        }}
                        role={!compact ? "button" : undefined}
                        tabIndex={!compact ? 0 : undefined}
                        onKeyDown={(e) => {
                          if (
                            !compact &&
                            (e.key === "Enter" || e.key === " ")
                          ) {
                            e.preventDefault();
                            setLightboxUrl(photo.imageUrl);
                          }
                        }}
                        aria-label={
                          !compact
                            ? `Perbesar foto dokumentasi ${index + 1}`
                            : undefined
                        }
                        className={`group relative shrink-0 overflow-hidden rounded-[20px] bg-[#072c4d] shadow-[0_14px_34px_-14px_rgba(7,44,77,0.24)] ring-1 ring-[#072c4d]/10 transition-shadow duration-300 hover:shadow-[0_20px_42px_-14px_rgba(7,44,77,0.34)] ${
                          !compact ? "cursor-pointer" : ""
                        } ${
                          compact
                            ? "h-[215px] w-[190px] sm:h-[240px] sm:w-[215px]"
                            : "h-[285px] w-[245px] sm:h-[335px] sm:w-[285px] md:h-[360px] md:w-[305px]"
                        } ${isActive ? "ring-[#072c4d]/25" : ""}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo.imageUrl}
                          alt=""
                          loading="lazy"
                          onError={() =>
                            setFailedIds((prev) => ({
                              ...prev,
                              [photo.id]: true,
                            }))
                          }
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Pagination Dots persis di kiri bawah card pertama (hanya jika > 1 foto asli) */}
              {totalItems > 1 && (
                <div
                  className="mt-5 flex items-center gap-2 pl-0.5"
                  role="tablist"
                  aria-label="Navigasi slide galeri"
                >
                  {validPhotos.map((photo, idx) => {
                    const isSelected = idx === safeIndex;
                    return (
                      <button
                        key={photo.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        aria-label={`Slide ${idx + 1}`}
                        onClick={() => setActiveIndex(idx)}
                        className={`h-2.5 rounded-full transition-all duration-300 ${
                          isSelected
                            ? "w-6 bg-[#D7AE46]"
                            : "w-2.5 border border-[#072c4d]/45 bg-transparent hover:border-[#072c4d]"
                        }`}
                      />
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Lightbox Pratinjau Penuh saat Foto Diklik */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#04182b]/85 p-4 backdrop-blur-md"
          onClick={() => setLightboxUrl(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau foto galeri"
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            aria-label="Tutup pratinjau"
            className="absolute right-5 top-5 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          <div
            className="relative max-h-[86vh] max-w-4xl overflow-hidden rounded-[22px] shadow-2xl ring-1 ring-white/15"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxUrl}
              alt=""
              className="max-h-[86vh] w-auto max-w-full object-contain"
            />
          </div>
        </div>
      )}
    </>
  );
}

interface LandingGallerySectionProps {
  config: LandingGalleryConfigData;
}

export function LandingGallerySection({ config }: LandingGallerySectionProps) {
  return (
    <section
      id="galeri"
      className="relative overflow-hidden border-y border-slate-200/80 bg-[#edf3f9] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <GalleryInteractiveShowcase
          heading={config.heading}
          description={config.description}
          photos={config.photos}
        />
      </div>
    </section>
  );
}
