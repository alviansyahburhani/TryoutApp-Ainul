"use client";

import {
  useEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export type LandingPlatformStats = {
  modulesCount: number;
  tryoutsCount: number;
  questionsCount: number;
  participantsCount: number;
  chaptersCount?: number;
};

function formatIdNumber(val: number): string {
  return new Intl.NumberFormat("id-ID").format(Math.max(0, Math.round(val)));
}

/**
 * Pembungkus Bento Card Interaktif:
 * - Spotlight cahaya mengikuti kursor 120fps via CSS Variables (tanpa re-render React)
 * - Efek 3D micro-tilt lembut memakai GSAP quickTo
 */
function BentoInteractiveTile({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const rxToRef = useRef<gsap.QuickToFunc | null>(null);
  const ryToRef = useRef<gsap.QuickToFunc | null>(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    const canHover =
      typeof window !== "undefined" &&
      window.matchMedia(
        "(hover: hover) and (prefers-reduced-motion: no-preference)",
      ).matches;
    if (!canHover) return;

    gsap.set(el, {
      transformPerspective: 950,
      transformStyle: "preserve-3d",
      rotationX: 0,
      rotationY: 0,
    });
    rxToRef.current = gsap.quickTo(el, "rotationX", {
      duration: 0.45,
      ease: "power3.out",
    });
    ryToRef.current = gsap.quickTo(el, "rotationY", {
      duration: 0.45,
      ease: "power3.out",
    });

    return () => {
      rxToRef.current = null;
      ryToRef.current = null;
    };
  }, []);

  function handlePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    el.style.setProperty("--spot-x", `${x}px`);
    el.style.setProperty("--spot-y", `${y}px`);

    if (rxToRef.current && ryToRef.current) {
      const normX = (x / rect.width - 0.5) * 2;
      const normY = (y / rect.height - 0.5) * 2;
      rxToRef.current(-normY * 3.2);
      ryToRef.current(normX * 3.2);
    }
  }

  function handlePointerLeave() {
    if (rxToRef.current && ryToRef.current) {
      rxToRef.current(0);
      ryToRef.current(0);
    }
  }

  return (
    <div
      ref={cardRef}
      data-gsap="bento-tile"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={
        {
          "--spot-x": "50%",
          "--spot-y": "35%",
        } as React.CSSProperties
      }
      className={`group relative overflow-hidden rounded-[26px] border border-slate-200/90 bg-[#eaf0f6] p-3.5 shadow-[0_12px_32px_-16px_rgba(7,44,77,0.1)] transition-[border-color,box-shadow] duration-300 hover:border-[#0c4f82]/35 hover:shadow-[0_24px_48px_-16px_rgba(7,44,77,0.18)] sm:p-4 ${className}`}
    >
      {/* Spotlight Radial Mengikuti Kursor */}
      <div
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(300px circle at var(--spot-x) var(--spot-y), rgba(56,189,248,0.22), rgba(12,79,130,0.05) 45%, transparent 72%)",
        }}
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />

      {/* Pola Grid Titik Halus */}
      <div
        aria-hidden="true"
        style={{
          backgroundImage:
            "radial-gradient(rgba(7,44,77,0.08) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
        className="pointer-events-none absolute inset-0 opacity-65"
      />

      {children}
    </div>
  );
}

export function LandingStatsSection({
  stats,
}: {
  stats: LandingPlatformStats;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const chaptersTotal = stats.chaptersCount ?? 0;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        scrollTrigger: {
          trigger: el,
          start: "top 84%",
          once: true,
        },
      });

      tl.from('[data-gsap="bento-header"]', {
        y: 22,
        opacity: 0,
        duration: 0.65,
        clearProps: "transform,opacity",
      }).from(
        '[data-gsap="bento-tile"]',
        {
          y: 28,
          scale: 0.96,
          opacity: 0,
          duration: 0.65,
          stagger: 0.085,
          clearProps: "opacity,y,scale",
        },
        "-=0.38",
      );

      // Animasi counter angka naik mulus dari 0
      const numberNodes = el.querySelectorAll<HTMLElement>(
        '[data-gsap="stat-number"]',
      );
      numberNodes.forEach((node) => {
        const targetVal = Number(node.dataset.target ?? "0");
        if (!Number.isFinite(targetVal) || targetVal <= 0) return;

        const counter = { val: 0 };
        node.textContent = "0";
        gsap.to(counter, {
          val: targetVal,
          duration: 1.55,
          ease: "power2.out",
          scrollTrigger: {
            trigger: el,
            start: "top 84%",
            once: true,
          },
          onUpdate: () => {
            node.textContent = formatIdNumber(counter.val);
          },
          onComplete: () => {
            node.textContent = formatIdNumber(targetVal);
          },
        });
      });
    }, el);

    return () => mm.revert();
  }, [
    stats.modulesCount,
    stats.tryoutsCount,
    stats.questionsCount,
    stats.participantsCount,
    chaptersTotal,
  ]);

  return (
    <section
      ref={sectionRef}
      id="statistik"
      aria-label="Statistik ekosistem belajar ABDI Institute"
      className="relative px-4 pt-10 pb-20 sm:px-6 lg:px-8 lg:pt-14 lg:pb-24"
    >
      <div className="mx-auto max-w-6xl">
        {/* Header Tengah Sesuai Referensi */}
        <div
          data-gsap="bento-header"
          className="mx-auto max-w-2xl text-center"
        >
          <h2 className="text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
            Kekuatan Ekosistem Belajar Kami
          </h2>
          <p className="mt-3 text-xs leading-relaxed text-slate-500 sm:text-sm">
            Seluruh modul materi, paket simulasi CAT, hingga ribuan bank soal
            terhubung dalam satu sistem evaluasi terukur untuk mendukung target
            kelulusanmu.
          </p>
        </div>

        {/* Bento Grid 2 Kolom Asimetris Persis Layout Referensi */}
        <div className="mt-11 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* ==================== SISI KIRI (2 Kartu Vertikal + 1 Banner Gelap Bawah) ==================== */}
          <div className="flex flex-col gap-5 lg:col-span-6">
            <div className="grid flex-1 grid-cols-1 gap-5 sm:grid-cols-2">
              {/* 1. Kartu Vertikal Kiri: Modul Materi PDF */}
              <BentoInteractiveTile className="flex min-h-[300px] flex-col justify-between sm:min-h-[325px]">
                {/* Kanvas Interaktif Atas */}
                <div className="relative z-10 flex flex-1 flex-col justify-between p-2">
                  <div className="flex items-start justify-between">
                    <div className="flex items-baseline gap-0.5">
                      <span
                        data-gsap="stat-number"
                        data-target={stats.modulesCount}
                        className="text-4xl font-black tracking-tight text-[#072c4d] transition-transform duration-300 group-hover:scale-105 sm:text-[44px]"
                      >
                        {formatIdNumber(stats.modulesCount)}
                      </span>
                      {stats.modulesCount > 0 && (
                        <span className="text-xl font-black text-[#B88928]">
                          +
                        </span>
                      )}
                    </div>
                    <span className="rounded-full border border-[#0c4f82]/15 bg-white/85 px-2.5 py-1 text-[10px] font-extrabold text-[#0c4f82] shadow-2xs">
                      PDF
                    </span>
                  </div>

                  {/* Ilustrasi Tumpukan Lembar Modul yang Mekar Saat Hover */}
                  <div
                    aria-hidden="true"
                    className="relative mx-auto my-4 flex h-28 w-36 items-center justify-center"
                  >
                    <div className="absolute h-24 w-20 -translate-x-5 rotate-[-8deg] rounded-xl border border-slate-200 bg-white/80 p-2.5 shadow-sm transition-all duration-500 ease-out group-hover:-translate-x-9 group-hover:-translate-y-1 group-hover:rotate-[-15deg]">
                      <div className="h-1.5 w-8 rounded-full bg-slate-300" />
                      <div className="mt-2 h-1.5 w-12 rounded-full bg-slate-200" />
                    </div>
                    <div className="absolute h-24 w-20 translate-x-5 rotate-[8deg] rounded-xl border border-slate-200 bg-white/85 p-2.5 shadow-sm transition-all duration-500 ease-out group-hover:translate-x-9 group-hover:-translate-y-1 group-hover:rotate-[15deg]">
                      <div className="h-1.5 w-9 rounded-full bg-sky-200" />
                      <div className="mt-2 h-1.5 w-11 rounded-full bg-slate-200" />
                    </div>
                    <div className="relative z-10 flex h-26 w-22 flex-col justify-between rounded-xl border border-[#0c4f82]/20 bg-white p-3 shadow-md transition-transform duration-500 ease-out group-hover:-translate-y-2 group-hover:scale-105">
                      <span className="inline-block h-2 w-9 rounded-full bg-[#0c4f82]" />
                      <div className="space-y-1.5">
                        <div className="h-1.5 w-full rounded-full bg-slate-200" />
                        <div className="h-1.5 w-4/5 rounded-full bg-slate-200" />
                        <div className="h-1.5 w-3/5 rounded-full bg-[#38bdf8]/60" />
                      </div>
                      <span className="text-[9px] font-black text-[#072c4d]">
                        MODUL INTI
                      </span>
                    </div>
                  </div>
                </div>

                {/* Dock Bar Biru Tua Bawah Persis Referensi */}
                <div className="relative z-10 rounded-2xl bg-[#072c4d] px-4 py-3.5 text-center text-white shadow-md transition-colors duration-300 group-hover:bg-[#0c4f82]">
                  <p className="text-xs font-black tracking-wider uppercase">
                    Modul Materi PDF
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold text-sky-200/85">
                    Rangkuman Sesuai Kisi-Kisi
                  </p>
                </div>
              </BentoInteractiveTile>

              {/* 2. Kartu Vertikal Kanan: Paket Simulasi CAT */}
              <BentoInteractiveTile className="flex min-h-[300px] flex-col justify-between sm:min-h-[325px]">
                <div className="relative z-10 flex flex-1 flex-col justify-between p-2">
                  <div className="flex items-start justify-between">
                    <div className="flex items-baseline gap-0.5">
                      <span
                        data-gsap="stat-number"
                        data-target={stats.tryoutsCount}
                        className="text-4xl font-black tracking-tight text-[#072c4d] transition-transform duration-300 group-hover:scale-105 sm:text-[44px]"
                      >
                        {formatIdNumber(stats.tryoutsCount)}
                      </span>
                      {stats.tryoutsCount > 0 && (
                        <span className="text-xl font-black text-[#B88928]">
                          +
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-white/85 px-2.5 py-1 text-[10px] font-extrabold text-emerald-700 shadow-2xs">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      CAT
                    </span>
                  </div>

                  {/* Ilustrasi Dial Timer & Skor yang Bereaksi Saat Hover */}
                  <div
                    aria-hidden="true"
                    className="relative mx-auto my-4 flex h-28 w-36 items-center justify-center"
                  >
                    <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-[#0c4f82]/15 bg-white shadow-md transition-transform duration-500 ease-out group-hover:scale-108">
                      <svg
                        className="absolute inset-0 h-full w-full -rotate-90 text-[#0c4f82] transition-transform duration-700 ease-out group-hover:rotate-[25deg]"
                        viewBox="0 0 100 100"
                      >
                        <circle
                          cx="50"
                          cy="50"
                          r="42"
                          fill="none"
                          stroke="currentColor"
                          strokeOpacity="0.12"
                          strokeWidth="7"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r="42"
                          fill="none"
                          stroke="#D7AE46"
                          strokeWidth="7"
                          strokeLinecap="round"
                          strokeDasharray="195 264"
                        />
                      </svg>
                      <div className="text-center leading-none">
                        <span className="block font-mono text-xs font-black text-[#072c4d]">
                          100:00
                        </span>
                        <span className="mt-1 block text-[9px] font-extrabold text-slate-400">
                          REAL-TIME
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Dock Bar Biru Tua Bawah */}
                <div className="relative z-10 rounded-2xl bg-[#072c4d] px-4 py-3.5 text-center text-white shadow-md transition-colors duration-300 group-hover:bg-[#0c4f82]">
                  <p className="text-xs font-black tracking-wider uppercase">
                    Paket Simulasi CAT
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold text-sky-200/85">
                    Timer &amp; Ambang Batas Resmi
                  </p>
                </div>
              </BentoInteractiveTile>
            </div>

            {/* 3. Banner Gelap Bawah Kiri: Peserta Terdaftar + Tombol Pill Putih (Persis 250+ di Referensi) */}
            <div
              data-gsap="bento-tile"
              className="group relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-[24px] bg-[linear-gradient(120deg,#04182b_0%,#072c4d_58%,#0c4f82_100%)] px-6 py-5 text-white shadow-[0_20px_44px_-15px_rgba(4,24,43,0.4)]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 right-10 h-32 w-32 rounded-full bg-[#38bdf8]/20 blur-2xl transition-transform duration-500 group-hover:scale-125"
              />

              <div className="relative z-10 flex items-center gap-4">
                <div className="flex items-baseline gap-0.5">
                  <span
                    data-gsap="stat-number"
                    data-target={stats.participantsCount}
                    className="text-3xl font-black tracking-tight text-white sm:text-4xl"
                  >
                    {formatIdNumber(stats.participantsCount)}
                  </span>
                  {stats.participantsCount > 0 && (
                    <span className="text-xl font-black text-[#F3D77D]">+</span>
                  )}
                </div>

                <div className="border-l border-white/18 pl-4 leading-snug">
                  <p className="text-xs font-extrabold text-white sm:text-sm">
                    Peserta Terdaftar
                  </p>
                  <p className="text-[11px] font-medium text-sky-200/80">
                    Pejuang Kedinasan &amp; CPNS aktif
                  </p>
                </div>
              </div>

              <Link
                href="/register"
                className="relative z-10 inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-white px-5 text-xs font-extrabold text-[#072c4d] shadow-sm transition duration-200 hover:bg-[#D7AE46] hover:text-[#04182b]"
              >
                <span>Gabung Gratis</span>
                <svg
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <line x1="7" y1="17" x2="17" y2="7" />
                  <polyline points="7 7 17 7 17 17" />
                </svg>
              </Link>
            </div>
          </div>

          {/* ==================== SISI KANAN (2 Kartu Landscape Lebar Bertumpuk) ==================== */}
          <div className="grid grid-cols-1 gap-5 lg:col-span-6 lg:grid-rows-2">
            {/* 4. Kartu Lebar Atas Kanan: Bank Soal & Pembahasan */}
            <BentoInteractiveTile className="flex min-h-[205px] flex-col justify-between">
              <div className="relative z-10 flex flex-1 flex-wrap items-center justify-between gap-4 px-3 py-2">
                <div>
                  <span className="inline-block rounded-full border border-[#0c4f82]/15 bg-white/85 px-2.5 py-0.5 text-[10px] font-extrabold text-[#0c4f82]">
                    TERKURASI
                  </span>
                  <div className="mt-2 flex items-baseline gap-0.5">
                    <span
                      data-gsap="stat-number"
                      data-target={stats.questionsCount}
                      className="text-4xl font-black tracking-tight text-[#072c4d] transition-transform duration-300 group-hover:scale-105 sm:text-5xl"
                    >
                      {formatIdNumber(stats.questionsCount)}
                    </span>
                    {stats.questionsCount > 0 && (
                      <span className="text-2xl font-black text-[#B88928]">
                        +
                      </span>
                    )}
                  </div>
                </div>

                {/* Matriks Subtes Interaktif (Naik Berurutan Saat Hover) */}
                <div
                  aria-hidden="true"
                  className="flex items-center gap-2 sm:gap-2.5"
                >
                  {[
                    { code: "TWK", tag: "Nasionalisme", delay: "delay-0" },
                    { code: "TIU", tag: "Penalaran", delay: "delay-75" },
                    { code: "TKP", tag: "Skor 1–5", delay: "delay-150" },
                  ].map((pill) => (
                    <div
                      key={pill.code}
                      className={`rounded-2xl border border-slate-200/90 bg-white px-3 py-2.5 text-center shadow-xs transition-all duration-300 ${pill.delay} group-hover:-translate-y-1.5 group-hover:border-[#0c4f82]/35 group-hover:shadow-md`}
                    >
                      <span className="block text-xs font-black text-[#072c4d]">
                        {pill.code}
                      </span>
                      <span className="mt-0.5 block text-[9px] font-semibold text-slate-400">
                        {pill.tag}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dock Bar Biru Tua Lebar Bawah */}
              <div className="relative z-10 rounded-2xl bg-[#072c4d] px-5 py-3.5 text-center text-white shadow-md transition-colors duration-300 group-hover:bg-[#0c4f82]">
                <p className="text-xs font-black tracking-wider uppercase sm:text-[13px]">
                  Bank Soal &amp; Pembahasan
                </p>
                <p className="mt-0.5 text-[10px] font-semibold text-sky-200/85">
                  Dilengkapi Kunci Jawaban &amp; Evaluasi Mendalam
                </p>
              </div>
            </BentoInteractiveTile>

            {/* 5. Kartu Lebar Bawah Kanan: Bab Pembelajaran Terstruktur */}
            <BentoInteractiveTile className="flex min-h-[205px] flex-col justify-between">
              <div className="relative z-10 flex flex-1 flex-wrap items-center justify-between gap-4 px-3 py-2">
                <div>
                  <span className="inline-block rounded-full border border-[#B88928]/25 bg-white/85 px-2.5 py-0.5 text-[10px] font-extrabold text-[#9A701C]">
                    SISTEMATIS
                  </span>
                  <div className="mt-2 flex items-baseline gap-0.5">
                    <span
                      data-gsap="stat-number"
                      data-target={chaptersTotal}
                      className="text-4xl font-black tracking-tight text-[#072c4d] transition-transform duration-300 group-hover:scale-105 sm:text-5xl"
                    >
                      {formatIdNumber(chaptersTotal)}
                    </span>
                    {chaptersTotal > 0 && (
                      <span className="text-2xl font-black text-[#B88928]">
                        +
                      </span>
                    )}
                  </div>
                </div>

                {/* Alur Tahapan Bab yang Menyala Saat Hover */}
                <div
                  aria-hidden="true"
                  className="relative flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-xs transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-md"
                >
                  {["Bab 01", "Bab 02", "Evaluasi"].map((stage, i) => (
                    <div key={stage} className="flex items-center gap-2.5">
                      <div className="text-center">
                        <span
                          className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-black transition-colors duration-300 ${
                            i === 0
                              ? "bg-[#072c4d] text-white"
                              : "bg-slate-100 text-[#072c4d] group-hover:bg-[#D7AE46] group-hover:text-[#04182b]"
                          }`}
                        >
                          0{i + 1}
                        </span>
                        <span className="mt-1 block text-[9px] font-bold text-slate-500">
                          {stage}
                        </span>
                      </div>
                      {i < 2 && (
                        <span className="h-[2px] w-4 rounded-full bg-slate-200 transition-colors duration-500 group-hover:bg-[#0c4f82]" />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Dock Bar Biru Tua Lebar Bawah */}
              <div className="relative z-10 rounded-2xl bg-[#072c4d] px-5 py-3.5 text-center text-white shadow-md transition-colors duration-300 group-hover:bg-[#0c4f82]">
                <p className="text-xs font-black tracking-wider uppercase sm:text-[13px]">
                  Bab Pembelajaran Terbuka
                </p>
                <p className="mt-0.5 text-[10px] font-semibold text-sky-200/85">
                  Tahapan Belajar Bertahap dari Dasar hingga Mahir
                </p>
              </div>
            </BentoInteractiveTile>
          </div>
        </div>
      </div>
    </section>
  );
}
