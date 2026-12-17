"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const SUBJECT_ITEMS = [
  {
    code: "TWK",
    subtitle: "Wawasan Kebangsaan",
    detail: "Nasionalisme, Integritas, Bela Negara & Pilar Negara",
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
    detail: "Kemampuan Verbal, Numerik, Silogisme & Figural",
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
        <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 4.44-2.04Z" />
        <path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24A2.5 2.5 0 0 0 14.5 2Z" />
      </svg>
    ),
  },
  {
    code: "TKP",
    subtitle: "Karakteristik Pribadi",
    detail: "Pelayanan Publik, Profesionalisme & Jejaring Kerja",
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
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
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
            stagger: 0.08,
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
        className="mx-auto max-w-6xl rounded-[28px] border border-slate-200/80 bg-white px-5 py-6 shadow-[0_20px_50px_-15px_rgba(7,44,77,0.12)] sm:px-10 sm:py-8"
      >
        <p
          data-gsap="subjects-heading"
          className="text-center text-xs font-extrabold tracking-wide text-slate-800 sm:text-[13px]"
        >
          Cakupan Materi &amp; Simulasi Ujian SKD Sesuai Kisi-Kisi Resmi
        </p>

        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:mt-6 sm:grid-cols-3 sm:gap-5">
          {SUBJECT_ITEMS.map((item) => (
            <div
              key={item.code}
              data-gsap="subject-item"
              className="group flex items-start gap-3.5 rounded-2xl border border-slate-200/75 bg-slate-50/70 px-4 py-3.5 transition duration-200 hover:-translate-y-0.5 hover:border-sky-200 hover:bg-white hover:shadow-md"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#072c4d]/10 text-[#072c4d] transition-colors duration-200 group-hover:bg-[#072c4d] group-hover:text-[#F3D77D]">
                {item.icon}
              </span>
              <div className="min-w-0 leading-snug">
                <div className="flex items-baseline gap-2">
                  <span className="text-base font-black tracking-tight text-[#072c4d] sm:text-lg">
                    {item.code}
                  </span>
                  <span className="truncate text-xs font-extrabold text-slate-700">
                    {item.subtitle}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                  {item.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
