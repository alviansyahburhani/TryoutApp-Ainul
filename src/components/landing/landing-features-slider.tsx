"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

type FeatureSlide = {
  id: string;
  stepNumber: number;
  tag: string;
  title: string;
  shortTitle: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  previewKind: "cat" | "pdf" | "analytics" | "chat" | "pro";
};

const FEATURE_SLIDES: FeatureSlide[] = [
  {
    id: "cat-simulation",
    stepNumber: 1,
    tag: "RUANG UJIAN REAL-TIME",
    title: "Simulasi CAT",
    shortTitle: "Simulasi CAT",
    description:
      "Rasakan atmosfer seleksi sesungguhnya dengan sistem timer hitung mundur otomatis, navigasi nomor soal cepat, penanda ragu-ragu, serta bobot penilaian TWK, TIU, dan TKP 1–5 sesuai standar resmi.",
    ctaLabel: "Coba Simulasi",
    ctaHref: "/register",
    previewKind: "cat",
  },
  {
    id: "pdf-modules",
    stepNumber: 2,
    tag: "MATERI TERSTRUKTUR",
    title: "Modul Materi",
    shortTitle: "Modul PDF",
    description:
      "Pelajari rangkuman materi inti yang disusun berurutan per bab menggunakan pembaca dokumen interaktif langsung di browser tanpa perlu repot mengunduh banyak file terpisah.",
    ctaLabel: "Baca Modul Gratis",
    ctaHref: "/register",
    previewKind: "pdf",
  },
  {
    id: "score-analytics",
    stepNumber: 3,
    tag: "EVALUASI AKURAT",
    title: "Analisis Skor",
    shortTitle: "Analisis Skor",
    description:
      "Begitu ujian selesai, sistem langsung menghitung skor per subtes, status kelulusan ambang batas (Passing Grade), grafik riwayat perkembangan, serta pembahasan kunci setiap butir soal.",
    ctaLabel: "Lihat Cara Kerja",
    ctaHref: "/register",
    previewKind: "analytics",
  },
  {
    id: "mentor-chat",
    stepNumber: 4,
    tag: "BIMBINGAN LANGSUNG",
    title: "Konsultasi Chat",
    shortTitle: "Chat Mentor",
    description:
      "Bingung memahami konsep soal atau kendala aktivasi akun? Diskusikan langsung lewat ruang pesan terpadu bersama tim admin dan mentor langsung dari dalam dashboard belajar.",
    ctaLabel: "Mulai Diskusi",
    ctaHref: "/register",
    previewKind: "chat",
  },
  {
    id: "flexible-access",
    stepNumber: 5,
    tag: "AKSES FLEKSIBEL",
    title: "Aktivasi Cepat",
    shortTitle: "Akses & Pro",
    description:
      "Nikmati akses gratis pada bab awal dan paket percobaan tryout kapan saja, lalu tingkatkan ke akses penuh Pro melalui QRIS atau transfer dengan bukti struk invoice ber-QR Code resmi.",
    ctaLabel: "Daftar Gratis",
    ctaHref: "/register",
    previewKind: "pro",
  },
];

// Gandakan array untuk mendukung pergeseran loop tak terbatas (infinite seamless loop)
const LOOP_SLIDES = [...FEATURE_SLIDES, ...FEATURE_SLIDES];

function getMetrics() {
  const isDesktop =
    typeof window !== "undefined" ? window.innerWidth >= 640 : true;
  return isDesktop
    ? { activeW: 300, activeH: 416, smallW: 236, smallH: 332, gap: 20 }
    : { activeW: 262, activeH: 372, smallW: 212, smallH: 302, gap: 16 };
}

function FeatureCardVisual({
  kind,
  isExpanded,
}: {
  kind: FeatureSlide["previewKind"];
  isExpanded: boolean;
}) {
  if (kind === "cat") {
    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between rounded-2xl border border-white/14 bg-white/8 px-3.5 py-2 backdrop-blur-xs">
          <span className="rounded-lg bg-sky-300/18 px-2 py-0.5 text-[10px] font-extrabold text-sky-100">
            SKD • TIU
          </span>
          <span className="font-mono text-xs font-extrabold text-sky-100">
            01:28:45
          </span>
        </div>

        <div className="rounded-2xl border border-white/12 bg-white/7 p-3 backdrop-blur-xs">
          <p className="text-[10px] font-bold text-sky-100/75">Soal No. 14</p>
          <div className="mt-1.5 space-y-1.5">
            <div className="h-2 w-full rounded-full bg-white/25" />
            <div className="h-2 w-4/5 rounded-full bg-white/16" />
          </div>
          <div className="mt-2.5 space-y-1.5">
            {["A", "B", "C"].map((opt, idx) => (
              <div
                key={opt}
                className={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-[10px] font-bold ${
                  idx === 1
                    ? "border border-sky-300/40 bg-sky-300/18 text-white"
                    : "bg-white/6 text-sky-100/70"
                }`}
              >
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-black ${
                    idx === 1
                      ? "bg-sky-300 text-[#072c4d]"
                      : "bg-white/14 text-sky-100"
                  }`}
                >
                  {opt}
                </span>
                <span className="h-1.5 flex-1 rounded-full bg-current opacity-35" />
              </div>
            ))}
          </div>
        </div>

        <div
          className={`grid grid-cols-5 gap-1.5 overflow-hidden transition-all duration-500 ${
            isExpanded ? "max-h-20 pt-0.5 opacity-100" : "max-h-0 opacity-0"
          }`}
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <span
              key={n}
              className={`flex h-6 items-center justify-center rounded-lg text-[10px] font-extrabold ${
                n < 4
                  ? "bg-emerald-300/20 text-emerald-100"
                  : n === 4
                    ? "border border-sky-300/45 bg-sky-300/25 text-white"
                    : "bg-white/8 text-sky-100/65"
              }`}
            >
              {n}
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (kind === "pdf") {
    return (
      <div className="space-y-2">
        {[
          { bab: "Bab 01", title: "Pilar Kebangsaan & UUD", badge: "Gratis" },
          { bab: "Bab 02", title: "Silogisme & Numerik Cepat", badge: "Inti" },
          { bab: "Bab 03", title: "Jejaring Kerja & Pelayanan", badge: "Pro" },
        ].map((ch, idx) => (
          <div
            key={ch.bab}
            className={`rounded-2xl border p-2.5 backdrop-blur-xs ${
              idx === 0
                ? "border-sky-300/35 bg-white/13"
                : "border-white/10 bg-white/7"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold text-sky-200">
                {ch.bab}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                  idx === 0
                    ? "bg-emerald-300/20 text-emerald-100"
                    : "bg-white/12 text-sky-100"
                }`}
              >
                {ch.badge}
              </span>
            </div>
            <p className="mt-1 truncate text-xs font-bold text-white">
              {ch.title}
            </p>
          </div>
        ))}
        <div
          className={`overflow-hidden transition-all duration-500 ${
            isExpanded ? "max-h-16 opacity-100" : "max-h-0 opacity-0"
          }`}
        >
          <div className="rounded-2xl border border-white/10 bg-white/7 px-3 py-2">
            <div className="flex items-center justify-between text-[10px] font-bold text-sky-100/85">
              <span>Progres Baca</span>
              <span className="text-sky-200">75%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/14">
              <div className="h-full w-3/4 rounded-full bg-sky-300" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (kind === "analytics") {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between rounded-2xl border border-white/14 bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
          <div>
            <p className="text-[10px] font-bold text-sky-200/85">Total Skor</p>
            <p className="text-xl font-black text-white">447</p>
          </div>
          <span className="rounded-full border border-emerald-300/35 bg-emerald-300/20 px-2.5 py-1 text-[9px] font-extrabold text-emerald-100">
            LULUS PG
          </span>
        </div>

        <div className="space-y-2 rounded-2xl border border-white/12 bg-white/7 p-3.5 backdrop-blur-xs">
          {[
            { label: "TWK", score: "110", pct: "w-[74%]" },
            { label: "TIU", score: "145", pct: "w-[84%]" },
            { label: "TKP", score: "192", pct: "w-[88%]" },
          ].map((row) => (
            <div key={row.label}>
              <div className="flex justify-between text-[10px] font-extrabold text-sky-100">
                <span>{row.label}</span>
                <span className="text-sky-200">{row.score}</span>
              </div>
              <div className="mt-1 h-1.5 w-full rounded-full bg-white/14">
                <div className={`h-full rounded-full bg-sky-300 ${row.pct}`} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (kind === "chat") {
    return (
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 rounded-2xl border border-white/14 bg-white/10 px-3 py-2 backdrop-blur-xs">
          <span className="h-2 w-2 rounded-full bg-emerald-300" />
          <span className="text-[11px] font-extrabold text-white">
            Ruang Mentor &amp; Admin
          </span>
        </div>

        <div className="ml-4 rounded-2xl rounded-tr-xs border border-sky-300/30 bg-sky-300/20 px-3 py-2 text-[10px] font-semibold text-white backdrop-blur-xs">
          Kak, cara cepat bedakan soal penalaran analitis TIU gimana ya?
        </div>

        <div className="mr-3 rounded-2xl rounded-tl-xs border border-white/12 bg-white/10 px-3 py-2 text-[10px] font-medium text-sky-100/95 backdrop-blur-xs">
          Buat tabel urutan syarat dulu ya, yuk kita bedah contohnya di Bab 2!
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-sky-300/30 bg-white/11 p-3.5 backdrop-blur-xs">
        <div className="flex items-center justify-between">
          <span className="rounded-full border border-sky-300/35 bg-sky-300/20 px-2.5 py-0.5 text-[9px] font-extrabold text-sky-100">
            AKSES PRO
          </span>
          <span className="text-[10px] font-bold text-emerald-200">Aktif</span>
        </div>
        <p className="mt-2 text-sm font-black text-white">
          Semua Modul &amp; Tryout
        </p>
        <p className="mt-0.5 text-[10px] text-sky-100/75">
          Verifikasi cepat + Invoice QR resmi
        </p>
      </div>

      <div className="space-y-1.5 rounded-2xl border border-white/12 bg-white/7 p-3 text-[10px] font-semibold text-sky-100 backdrop-blur-xs">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
          <span>Gratis coba bab awal &amp; simulasi</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-300" />
          <span>Pembayaran QRIS &amp; Transfer Bank</span>
        </div>
      </div>
    </div>
  );
}

export function LandingFeaturesSlider() {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const virtualIndexRef = useRef(0);

  const [activeIndex, setActiveIndex] = useState(0);
  const [activeVirtualSlot, setActiveVirtualSlot] = useState(0);
  const [interactionTick, setInteractionTick] = useState(0);
  const [isTrackHovered, setIsTrackHovered] = useState(false);

  const total = FEATURE_SLIDES.length;
  const activeSlide = FEATURE_SLIDES[activeIndex];

  // Sinkronisasi posisi dan ukuran awal kartu tanpa lompatan
  const applyInstantLayout = useCallback((vIdx: number) => {
    const track = trackRef.current;
    if (!track) return;

    const { activeW, activeH, smallW, smallH, gap } = getMetrics();
    const stepPx = smallW + gap;
    const cards = track.querySelectorAll<HTMLElement>(
      '[data-gsap="slider-card"]',
    );

    gsap.set(track, { x: -vIdx * stepPx, gap: `${gap}px` });
    cards.forEach((card, i) => {
      const isAct = i === vIdx;
      gsap.set(card, {
        width: isAct ? activeW : smallW,
        height: isAct ? activeH : smallH,
      });
    });
  }, []);

  // Fungsi utama transisi GSAP mulus antar-kartu (mendukung seamless loop)
  const animateToVirtual = useCallback(
    (targetVirtual: number, bumpTimer = false) => {
      const track = trackRef.current;
      if (!track) return;

      tlRef.current?.kill();

      const nextReal = ((targetVirtual % total) + total) % total;
      virtualIndexRef.current = targetVirtual;
      setActiveIndex(nextReal);
      setActiveVirtualSlot(targetVirtual);
      if (bumpTimer) {
        setInteractionTick((t) => t + 1);
      }

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReduced) {
        const wrapped = targetVirtual >= total ? targetVirtual % total : targetVirtual;
        virtualIndexRef.current = wrapped;
        setActiveVirtualSlot(wrapped);
        applyInstantLayout(wrapped);
        return;
      }

      const { activeW, activeH, smallW, smallH, gap } = getMetrics();
      const stepPx = smallW + gap;
      const cards = track.querySelectorAll<HTMLElement>(
        '[data-gsap="slider-card"]',
      );

      const tl = gsap.timeline({
        defaults: { duration: 0.85, ease: "power3.inOut" },
        onComplete: () => {
          // Begitu mencapai klon di setengah kedua (5..9), reset tak terlihat ke 0..4
          if (targetVirtual >= total) {
            const wrapped = targetVirtual % total;
            virtualIndexRef.current = wrapped;
            setActiveVirtualSlot(wrapped);
            applyInstantLayout(wrapped);
          }
        },
      });

      tlRef.current = tl;

      tl.to(
        track,
        {
          x: -targetVirtual * stepPx,
        },
        0,
      );

      cards.forEach((card, i) => {
        const isAct = i === targetVirtual;
        tl.to(
          card,
          {
            width: isAct ? activeW : smallW,
            height: isAct ? activeH : smallH,
          },
          0,
        );
      });
    },
    [applyInstantLayout, total],
  );

  // Set ukuran awal & update saat layar di-resize
  useEffect(() => {
    applyInstantLayout(virtualIndexRef.current);

    function onResize() {
      tlRef.current?.kill();
      const wrapped = virtualIndexRef.current % total;
      virtualIndexRef.current = wrapped;
      setActiveVirtualSlot(wrapped);
      applyInstantLayout(wrapped);
    }

    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      tlRef.current?.kill();
    };
  }, [applyInstantLayout, total]);

  // Entrance animasi saat section pertama kali masuk viewport
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        scrollTrigger: {
          trigger: el,
          start: "top 82%",
          once: true,
        },
      });

      tl.from('[data-gsap="slider-stepper"]', {
        x: -20,
        opacity: 0,
        duration: 0.65,
        clearProps: "transform,opacity",
      })
        .from(
          '[data-gsap="slider-copy-wrap"]',
          {
            y: 24,
            opacity: 0,
            duration: 0.68,
            clearProps: "transform,opacity",
          },
          "-=0.45",
        )
        .from(
          '[data-gsap="slider-viewport"]',
          {
            x: 36,
            opacity: 0,
            duration: 0.75,
            clearProps: "transform,opacity",
          },
          "-=0.48",
        );
    }, el);

    return () => mm.revert();
  }, []);

  // Auto-slide berjalan mulus tiap 3.8 detik (hanya jeda saat kursor tepat di atas kartu)
  useEffect(() => {
    if (isTrackHovered) return;

    const timer = window.setInterval(() => {
      const curr = virtualIndexRef.current;
      // Pastikan curr berada di rentang 0..total-1 sebelum melangkah maju
      const normalized = curr >= total ? curr % total : curr;
      if (normalized !== curr) {
        applyInstantLayout(normalized);
        virtualIndexRef.current = normalized;
      }
      animateToVirtual(normalized + 1, false);
    }, 3800);

    return () => window.clearInterval(timer);
  }, [animateToVirtual, applyInstantLayout, isTrackHovered, interactionTick, total]);

  function handleNextManual() {
    const curr = virtualIndexRef.current;
    const normalized = curr >= total ? curr % total : curr;
    if (normalized !== curr) {
      applyInstantLayout(normalized);
      virtualIndexRef.current = normalized;
    }
    animateToVirtual(normalized + 1, true);
  }

  function handlePrevManual() {
    let curr = virtualIndexRef.current;
    if (curr <= 0) {
      // Lompat tak terlihat ke klon (index 5) lalu geser mundur mulus ke 4
      curr = total;
      virtualIndexRef.current = curr;
      applyInstantLayout(curr);
    }
    animateToVirtual(curr - 1, true);
  }

  function handleSelectRealIndex(targetIdx: number) {
    const curr = virtualIndexRef.current % total;
    if (targetIdx === curr) return;

    if (virtualIndexRef.current !== curr) {
      virtualIndexRef.current = curr;
      applyInstantLayout(curr);
    }

    // Jika target berada di belakang posisi sekarang, maju lewat klon agar tetap bergeser ke kiri secara mulus
    const nextVirtual = targetIdx > curr ? targetIdx : targetIdx + total;
    animateToVirtual(nextVirtual, true);
  }

  return (
    <section
      ref={sectionRef}
      id="keunggulan"
      aria-label="Fitur utama platform ABDI Institute"
      className="relative overflow-hidden border-y border-slate-200/80 bg-[#edf3f9] py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
          {/* 1. Kiri: Garis Stepper Vertikal 5 Titik (Horizontal di Mobile) */}
          <div
            data-gsap="slider-stepper"
            className="flex items-center justify-center lg:col-span-1 lg:justify-start"
          >
            {/* Stepper Desktop (Vertikal Persis Gambar Referensi) */}
            <div
              role="tablist"
              aria-label="Pilih fitur utama"
              className="relative hidden flex-col items-center justify-between py-2 lg:flex lg:h-[320px]"
            >
              <div
                aria-hidden="true"
                className="absolute inset-y-4 left-1/2 w-[1.5px] -translate-x-1/2 bg-[#072c4d]/22"
              />

              {FEATURE_SLIDES.map((slide, idx) => {
                const active = idx === activeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Fitur ${slide.stepNumber}: ${slide.title}`}
                    onClick={() => handleSelectRealIndex(idx)}
                    className={`relative z-10 flex cursor-pointer items-center justify-center rounded-full transition-all duration-500 ease-out ${
                      active
                        ? "h-10 w-10 bg-[#072c4d] text-xs font-black text-white shadow-[0_6px_18px_rgba(7,44,77,0.32)] ring-4 ring-[#edf3f9]"
                        : "h-3.5 w-3.5 bg-[#072c4d]/55 ring-4 ring-[#edf3f9] hover:scale-125 hover:bg-[#D7AE46]"
                    }`}
                  >
                    {active ? slide.stepNumber : null}
                  </button>
                );
              })}
            </div>

            {/* Stepper Mobile & Tablet (Horizontal) */}
            <div
              role="tablist"
              aria-label="Pilih fitur utama"
              className="relative flex w-full max-w-xs items-center justify-between lg:hidden"
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-4 top-1/2 h-[1.5px] -translate-y-1/2 bg-[#072c4d]/22"
              />
              {FEATURE_SLIDES.map((slide, idx) => {
                const active = idx === activeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Fitur ${slide.stepNumber}: ${slide.title}`}
                    onClick={() => handleSelectRealIndex(idx)}
                    className={`relative z-10 flex cursor-pointer items-center justify-center rounded-full transition-all duration-500 ease-out ${
                      active
                        ? "h-9 w-9 bg-[#072c4d] text-xs font-black text-white shadow-md ring-4 ring-[#edf3f9]"
                        : "h-3 w-3 bg-[#072c4d]/55 ring-4 ring-[#edf3f9]"
                    }`}
                  >
                    {active ? slide.stepNumber : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Tengah-Kiri: Slot Teks & Tombol Terkunci (Tidak Bergeser Naik-Turun Saat Kartu Berganti) */}
          <div data-gsap="slider-copy-wrap" className="lg:col-span-4">
            {/* Slot Tag Terkunci */}
            <div className="grid items-start">
              {FEATURE_SLIDES.map((slide, idx) => (
                <div
                  key={slide.id}
                  aria-hidden={idx !== activeIndex}
                  className={`col-start-1 row-start-1 justify-self-start rounded-full bg-[#072c4d]/8 px-3 py-1 text-[10px] font-extrabold tracking-[0.16em] text-[#0c4f82] uppercase transition-opacity duration-500 ${
                    idx === activeIndex
                      ? "opacity-100"
                      : "pointer-events-none opacity-0 select-none"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#D7AE46]" />
                    <span>{slide.tag}</span>
                  </span>
                </div>
              ))}
            </div>

            {/* Slot Judul Terkunci */}
            <div className="mt-4 grid items-start">
              {FEATURE_SLIDES.map((slide, idx) => {
                const Tag = idx === activeIndex ? "h2" : "p";
                return (
                  <Tag
                    key={slide.id}
                    aria-hidden={idx !== activeIndex}
                    className={`col-start-1 row-start-1 text-3xl leading-[1.1] font-black tracking-tight text-[#072c4d] transition-opacity duration-500 sm:text-4xl lg:text-[42px] ${
                      idx === activeIndex
                        ? "opacity-100"
                        : "pointer-events-none opacity-0 select-none"
                    }`}
                  >
                    {slide.title}
                  </Tag>
                );
              })}
            </div>

            {/* Slot Deskripsi Terkunci */}
            <div className="mt-4 grid items-start">
              {FEATURE_SLIDES.map((slide, idx) => (
                <p
                  key={slide.id}
                  aria-hidden={idx !== activeIndex}
                  className={`col-start-1 row-start-1 text-xs leading-relaxed text-slate-600 transition-opacity duration-500 sm:text-sm ${
                    idx === activeIndex
                      ? "opacity-100"
                      : "pointer-events-none opacity-0 select-none"
                  }`}
                >
                  {slide.description}
                </p>
              ))}
            </div>

            {/* Baris Tombol Terkunci Statis (Tinggi & Lebar Stabil) */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href={activeSlide.ctaHref}
                className="inline-flex h-11 min-w-[176px] items-center justify-center rounded-xl bg-[#072c4d] px-6 text-xs font-extrabold tracking-wider text-white uppercase shadow-sm transition-colors duration-200 hover:bg-[#D7AE46] hover:text-[#04182b]"
              >
                {activeSlide.ctaLabel}
              </Link>

              {/* Kontrol Prev / Next */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrevManual}
                  aria-label="Fitur sebelumnya"
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-slate-300/90 bg-white text-[#072c4d] transition hover:border-[#072c4d] hover:bg-[#072c4d] hover:text-white"
                >
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="15 18 9 12 15 6" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={handleNextManual}
                  aria-label="Fitur berikutnya"
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-slate-300/90 bg-white text-[#072c4d] transition hover:border-[#072c4d] hover:bg-[#072c4d] hover:text-white"
                >
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* 3. Kanan: Track Kartu Infinite Auto-Slide Halus dengan GSAP */}
          <div
            data-gsap="slider-viewport"
            onMouseEnter={() => setIsTrackHovered(true)}
            onMouseLeave={() => setIsTrackHovered(false)}
            className="-my-6 -ml-6 overflow-hidden py-10 pr-0 pl-7 lg:col-span-7"
          >
            <div
              ref={trackRef}
              className="flex min-h-[380px] items-center will-change-transform sm:min-h-[424px]"
              style={{ gap: "20px" }}
            >
              {LOOP_SLIDES.map((slide, slotIdx) => {
                const isSlotActive = slotIdx === activeVirtualSlot;

                return (
                  <div
                    key={`${slide.id}-${slotIdx}`}
                    data-gsap="slider-card"
                    onClick={() => {
                      if (!isSlotActive) {
                        animateToVirtual(slotIdx, true);
                      }
                    }}
                    role={isSlotActive ? undefined : "button"}
                    tabIndex={isSlotActive ? undefined : 0}
                    onKeyDown={(e) => {
                      if (
                        !isSlotActive &&
                        (e.key === "Enter" || e.key === " ")
                      ) {
                        e.preventDefault();
                        animateToVirtual(slotIdx, true);
                      }
                    }}
                    className={`relative flex shrink-0 flex-col justify-between overflow-hidden rounded-[26px] border bg-[linear-gradient(165deg,#083054_0%,#0c4575_55%,#115b96_100%)] p-5 text-white transition-[border-color,box-shadow] duration-700 ease-out will-change-[width,height] sm:p-6 ${
                      slotIdx === 0
                        ? "h-[372px] w-[262px] sm:h-[416px] sm:w-[300px]"
                        : "h-[302px] w-[212px] sm:h-[332px] sm:w-[236px]"
                    } ${
                      isSlotActive
                        ? "border-white/24 shadow-[0_22px_46px_-14px_rgba(7,44,77,0.3)]"
                        : "cursor-pointer border-white/12 shadow-[0_12px_28px_-12px_rgba(7,44,77,0.18)] hover:border-white/22"
                    }`}
                  >
                    {/* Lapisan Cahaya Lembut Aktif (Fade Halus Tanpa Patah) */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(56,189,248,0.18),transparent_62%)] transition-opacity duration-700 ${
                        isSlotActive ? "opacity-100" : "opacity-35"
                      }`}
                    />

                    {/* Redup Lembut untuk Kartu Pendamping agar Menyatu Mulus */}
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 bg-[#051d35]/22 transition-opacity duration-700 ${
                        isSlotActive ? "opacity-0" : "opacity-100"
                      }`}
                    />

                    {/* Header Kartu */}
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <span className="rounded-full border border-white/14 bg-white/10 px-2.5 py-1 text-[10px] font-extrabold tracking-wider text-sky-100">
                        0{slide.stepNumber}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold transition-all duration-500 ${
                          isSlotActive
                            ? "border-sky-300/35 bg-white/14 text-white"
                            : "border-white/10 bg-white/7 text-sky-100/70"
                        }`}
                      >
                        {isSlotActive && (
                          <span className="h-1.5 w-1.5 rounded-full bg-sky-300" />
                        )}
                        <span>{isSlotActive ? "Aktif" : "Berikutnya"}</span>
                      </span>
                    </div>

                    {/* Ilustrasi UI Mini Real-Time */}
                    <div className="relative z-10 my-auto py-2">
                      <FeatureCardVisual
                        kind={slide.previewKind}
                        isExpanded={isSlotActive}
                      />
                    </div>

                    {/* Judul Bawah Kartu */}
                    <div className="relative z-10 border-t border-white/12 pt-3">
                      <p className="truncate text-[10px] font-bold tracking-wider text-sky-200/75 uppercase">
                        {slide.tag}
                      </p>
                      <h3 className="mt-0.5 truncate text-base font-black text-white sm:text-lg">
                        {slide.shortTitle}
                      </h3>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
