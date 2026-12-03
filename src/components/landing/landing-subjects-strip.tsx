"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const SUBJECT_ITEMS = [
  {
    code: "TWK",
    subtitle: "Wawasan Kebangsaan",
    icon: (
      <svg
        className="h-6 w-6 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
  {
    code: "TIU",
    subtitle: "Intelegensia Umum",
    icon: (
      <svg
        className="h-6 w-6 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    code: "TKP",
    subtitle: "Karakteristik Pribadi",
    icon: (
      <svg
        className="h-6 w-6 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <polyline points="16 11 18 13 22 9" />
      </svg>
    ),
  },
  {
    code: "TPA",
    subtitle: "Potensi Akademik",
    icon: (
      <svg
        className="h-6 w-6 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <polygon points="12 2 2 7 12 12 22 7 12 2" />
        <polyline points="2 17 12 22 22 17" />
        <polyline points="2 12 12 17 22 12" />
      </svg>
    ),
  },
  {
    code: "TBI",
    subtitle: "Bahasa Inggris",
    icon: (
      <svg
        className="h-6 w-6 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    ),
  },
  {
    code: "SKB",
    subtitle: "Kompetensi & Psikotes",
    icon: (
      <svg
        className="h-6 w-6 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="8" r="6" />
        <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
      </svg>
    ),
  },
];

export function LandingSubjectsStrip() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        scrollTrigger: {
          trigger: el,
          start: "top 92%",
          once: true,
        },
      });

      tl.from('[data-gsap="subjects-card"]', {
        y: 26,
        opacity: 0,
        duration: 0.72,
        clearProps: "transform,opacity",
      })
        .from(
          '[data-gsap="subjects-heading"]',
          {
            y: 10,
            opacity: 0,
            duration: 0.45,
            clearProps: "transform,opacity",
          },
          "-=0.45",
        )
        .from(
          '[data-gsap="subject-item"]',
          {
            y: 14,
            opacity: 0,
            duration: 0.5,
            stagger: 0.065,
            clearProps: "transform,opacity",
          },
          "-=0.32",
        );
    }, el);

    return () => mm.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="program"
      aria-label="Jenis materi ujian yang tersedia"
      className="relative z-20 -mt-12 px-4 pb-8 sm:-mt-14 sm:px-6 lg:px-8"
    >
      <div
        data-gsap="subjects-card"
        className="mx-auto max-w-6xl rounded-[28px] border border-slate-200/80 bg-white px-6 py-6 shadow-[0_20px_50px_-15px_rgba(7,44,77,0.12)] sm:px-10 sm:py-8"
      >
        <p
          data-gsap="subjects-heading"
          className="text-center text-xs font-extrabold tracking-wide text-slate-800 sm:text-[13px]"
        >
          Cakupan Materi &amp; Simulasi Ujian Sesuai Kisi-Kisi Resmi
        </p>

        <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-6">
          {SUBJECT_ITEMS.map((item) => (
            <div
              key={item.code}
              data-gsap="subject-item"
              className="group flex items-center justify-center gap-2.5 rounded-2xl px-2 py-1.5 text-slate-500 transition duration-200 hover:-translate-y-0.5 hover:text-[#072c4d]"
            >
              <span className="text-slate-400 transition-colors duration-200 group-hover:text-[#0c4f82]">
                {item.icon}
              </span>
              <div className="leading-tight">
                <span className="block text-base font-black tracking-tight text-slate-600 transition-colors duration-200 group-hover:text-[#072c4d] sm:text-lg">
                  {item.code}
                </span>
                <span className="block text-[10px] font-semibold text-slate-400 transition-colors duration-200 group-hover:text-slate-600">
                  {item.subtitle}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
