"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type {
  LandingHowItWorksConfigData,
  LandingHowItWorksStep,
} from "@/app/actions/landing-actions";

gsap.registerPlugin(ScrollTrigger);

const STEP_DURATION_SEC = 4.2;

export function HowItWorksInteractiveCard({
  heading,
  steps,
  compact = false,
}: {
  heading: string;
  steps: LandingHowItWorksStep[];
  compact?: boolean;
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const listRef = useRef<HTMLDivElement>(null);
  const lineFillRef = useRef<HTMLDivElement>(null);
  const stepBtnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lineTweenRef = useRef<gsap.core.Tween | null>(null);

  const safeSteps = steps.length > 0 ? steps : [];
  const total = safeSteps.length;
  const currentIdx = activeIdx < total ? activeIdx : 0;

  // Hitung batas piksel atas & bawah setiap step pada rel garis vertikal agar menyambung tanpa putus
  const getStepSegmentBounds = useCallback(
    (idx: number): { startY: number; endY: number } => {
      const listEl = listRef.current;
      const btn = stepBtnRefs.current[idx];
      if (!listEl || !btn) return { startY: 0, endY: 0 };

      const totalH = listEl.offsetHeight;
      const startY = idx === 0 ? 0 : btn.offsetTop;
      const nextBtn = stepBtnRefs.current[idx + 1];
      const endY = idx >= total - 1 || !nextBtn ? totalH : nextBtn.offsetTop;

      return { startY, endY };
    },
    [total],
  );

  // Animasi garis mengalir kontinu dari atas ke bawah menembus tiap Step
  useEffect(() => {
    const fillEl = lineFillRef.current;
    if (!fillEl || total === 0) return;

    lineTweenRef.current?.kill();

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const { startY, endY } = getStepSegmentBounds(currentIdx);

    if (prefersReduced || paused) {
      // Saat dijeda (hover) atau reduced-motion: tahan tinggi garis halus sampai batas bawah step aktif
      lineTweenRef.current = gsap.to(fillEl, {
        height: endY,
        duration: 0.4,
        ease: "power2.out",
      });
      return () => {
        lineTweenRef.current?.kill();
      };
    }

    // Jika berawal dari Step pertama, mulai dari puncak 0px; selain itu lanjutkan mulus dari titik sambungan startY
    if (currentIdx === 0) {
      gsap.set(fillEl, { height: 0 });
    } else {
      gsap.set(fillEl, { height: startY });
    }

    lineTweenRef.current = gsap.to(fillEl, {
      height: endY,
      duration: STEP_DURATION_SEC,
      ease: "none",
      onComplete: () => {
        setActiveIdx((prev) => (prev + 1) % total);
      },
    });

    return () => {
      lineTweenRef.current?.kill();
    };
  }, [currentIdx, getStepSegmentBounds, paused, total]);

  // Sinkronisasi ulang tinggi garis jika layar di-resize
  useEffect(() => {
    function handleResize() {
      const fillEl = lineFillRef.current;
      if (!fillEl || total === 0) return;
      const { endY } = getStepSegmentBounds(currentIdx);
      gsap.set(fillEl, { height: endY });
    }
    window.addEventListener("resize", handleResize, { passive: true });
    return () => window.removeEventListener("resize", handleResize);
  }, [currentIdx, getStepSegmentBounds, total]);

  function handleSelectStep(idx: number) {
    lineTweenRef.current?.kill();
    const fillEl = lineFillRef.current;
    if (fillEl) {
      const { startY } = getStepSegmentBounds(idx);
      gsap.to(fillEl, {
        height: startY,
        duration: 0.32,
        ease: "power2.out",
      });
    }
    setActiveIdx(idx);
  }

  if (total === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-white/20 bg-[#072c4d] px-6 py-14 text-center text-white">
        <p className="text-sm font-extrabold">
          Belum ada data panduan cara kerja saat ini
        </p>
      </div>
    );
  }

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`relative overflow-hidden bg-[linear-gradient(135deg,#04182b_0%,#072c4d_52%,#0c4f82_100%)] text-white ${compact
        ? "rounded-3xl p-5 sm:p-7"
        : "w-full py-16 sm:py-20 lg:py-24"
        }`}
    >
      {/* Cahaya Ambient Dekoratif Halus */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 h-80 w-80 rounded-full bg-[#38bdf8]/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-28 h-96 w-96 rounded-full bg-[#D7AE46]/14 blur-3xl"
      />

      {/* Aksen Pita Diagonal Halus di Kiri Atas */}
      <svg
        aria-hidden="true"
        viewBox="0 0 180 110"
        fill="none"
        className="pointer-events-none absolute top-0 left-6 h-20 w-32 text-white/[0.05] sm:left-12 sm:h-28 sm:w-44"
      >
        <path d="M0 0H46L88 92H42L0 0Z" fill="currentColor" />
        <path d="M62 0H98L140 92H104L62 0Z" fill="currentColor" />
      </svg>

      <div
        className={`relative z-10 mx-auto grid grid-cols-1 items-center gap-8 ${compact
          ? "lg:grid-cols-12 lg:gap-6"
          : "max-w-7xl px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8"
          }`}
      >
        {/* Kiri: Judul Panduan + Kotak Gambar yang Berubah Mengikuti Step */}
        <div className="space-y-5 lg:col-span-7">
          <div>
            <h1
              className={`mt-2 leading-[1.15] font-black tracking-tight text-white ${compact ? "text-xl sm:text-2xl" : "text-2xl sm:text-4xl"
                }`}
            >
              {heading}
            </h1>
          </div>

          {/* Kotak Visual Kiri (Gambar Real dari Admin per Step, atau Kartu Biru Polos bila Kosong) */}
          <div className="grid aspect-[16/10] w-full overflow-hidden rounded-[26px] border border-white/18 bg-[#083258]/75 shadow-[0_24px_54px_-16px_rgba(2,12,24,0.55)] backdrop-blur-xs">
            {safeSteps.map((step, idx) => {
              const isActive = idx === currentIdx;
              const cleanImg = step.imageUrl.trim();
              const showImg = Boolean(cleanImg) && !failedUrls[cleanImg];

              return (
                <div
                  key={`${step.id}-${idx}`}
                  aria-hidden={!isActive}
                  className={`relative col-start-1 row-start-1 h-full w-full transition-all duration-500 ease-out ${isActive
                    ? "z-10 scale-100 opacity-100"
                    : "pointer-events-none z-0 scale-[1.03] opacity-0 select-none"
                    }`}
                >
                  {showImg ? (
                    <img
                      src={cleanImg}
                      alt={`Step ${idx + 1}: ${step.title}`}
                      onError={() =>
                        setFailedUrls((prev) => ({
                          ...prev,
                          [cleanImg]: true,
                        }))
                      }
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-[linear-gradient(145deg,#072c4d_0%,#0c4f82_55%,#1265a3_100%)] px-6 text-center">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-sky-200/80">
                        <svg
                          className="h-5 w-5"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <rect x="3" y="3" width="18" height="18" rx="3" />
                          <circle cx="8.5" cy="8.5" r="1.5" />
                          <path d="m21 15-5-5L5 21" />
                        </svg>
                      </div>
                      <p className="mt-3 text-xs font-bold text-sky-100/80 sm:text-sm">
                        Belum ada gambar pada langkah ini
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Kanan: Garis Vertikal Mengalir dari Atas ke Bawah + Kartu Step Berwarna Oranye */}
        <div className="lg:col-span-5">
          <div
            ref={listRef}
            role="tablist"
            aria-label="Langkah cara kerja"
            className="relative space-y-3 pl-6 sm:pl-8"
          >
            {/* Rel Dasar Garis Vertikal (Atas sampai Bawah) */}
            <div
              aria-hidden="true"
              className="absolute top-0 bottom-0 left-0 w-[3.5px] overflow-hidden rounded-full bg-white/16"
            >
              {/* Garis Aktif yang Mengalir Turun Menyambung Terus dari Atas ke Bawah */}
              <div
                ref={lineFillRef}
                className="w-full rounded-full bg-[linear-gradient(180deg,#38bdf8_0%,#F3D77D_55%,#D7AE46_100%)] shadow-[0_0_14px_rgba(215,174,70,0.75)]"
                style={{ height: 0 }}
              />
            </div>

            {safeSteps.map((step, idx) => {
              const active = idx === currentIdx;
              return (
                <button
                  key={`${step.id}-${idx}`}
                  ref={(el) => {
                    stepBtnRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectStep(idx)}
                  className={`group relative block w-full cursor-pointer rounded-2xl px-4 py-3.5 text-left transition-all duration-350 ease-out sm:px-5 ${active
                    ? "bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#C59832_100%)] text-[#04182b] shadow-[0_14px_32px_-8px_rgba(215,174,70,0.45)] ring-1 ring-[#F7E39C]/60"
                    : "border border-white/10 bg-white/[0.06] text-sky-100 hover:border-[#D7AE46]/50 hover:bg-[#D7AE46]/16"
                    }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-black tracking-wider uppercase transition-colors ${active ? "text-[#072c4d]" : "text-[#38bdf8]"
                        }`}
                    >
                      Step {idx + 1}
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full transition-all ${active
                        ? "scale-110 bg-[#04182b]"
                        : "bg-white/25 group-hover:bg-[#F3D77D]"
                        }`}
                    />
                  </div>

                  <p
                    className={`mt-0.5 text-sm font-extrabold transition-colors sm:text-[15px] ${active ? "text-[#04182b]" : "text-white/95"
                      }`}
                  >
                    {step.title}
                  </p>

                  {step.description && (
                    <p
                      className={`mt-1 line-clamp-2 text-xs leading-relaxed transition-colors ${active ? "font-medium text-[#04182b]/85" : "text-sky-100/75"
                        }`}
                    >
                      {step.description}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function LandingHowItWorksSection({
  config,
}: {
  config: LandingHowItWorksConfigData;
}) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from('[data-gsap="how-it-works-inner"]', {
        y: 26,
        opacity: 0,
        duration: 0.72,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: el,
          start: "top 85%",
          once: true,
        },
      });
    }, el);

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="cara-kerja"
      data-dark-section="true"
      aria-label="Panduan cara kerja platform"
      className="relative w-full"
    >
      <div data-gsap="how-it-works-inner" className="w-full">
        <HowItWorksInteractiveCard
          heading={config.heading}
          steps={config.steps}
        />
      </div>
    </section>
  );
}
