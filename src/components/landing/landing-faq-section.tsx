"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type {
  LandingFaqConfigData,
  LandingFaqItem,
} from "@/app/actions/landing-actions";

gsap.registerPlugin(ScrollTrigger);

export function FaqInteractiveBlock({
  heading,
  subtitle,
  items,
  compact = false,
}: {
  heading: string;
  subtitle: string;
  items: LandingFaqItem[];
  compact?: boolean;
}) {
  const [openId, setOpenId] = useState<string | null>(null);

  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-12 text-center">
        <p className="text-sm font-extrabold text-[#072c4d]">
          Belum ada daftar pertanyaan umum saat ini
        </p>
      </div>
    );
  }

  return (
    <div
      className={`grid grid-cols-1 items-start gap-8 lg:grid-cols-12 ${
        compact ? "lg:gap-6" : "lg:gap-12"
      }`}
    >
      {/* Kolom Kiri: Judul FAQ & Deskripsi Singkat Persis Layout Referensi */}
      <div data-gsap="faq-left" className="lg:col-span-5">
        <h2
          className={`font-black tracking-tight text-slate-900 ${
            compact ? "text-xl sm:text-2xl" : "text-3xl sm:text-4xl"
          }`}
        >
          {heading}
        </h2>
        {subtitle && (
          <p className="mt-3 max-w-md text-xs leading-relaxed text-slate-600 sm:text-sm">
            {subtitle}
          </p>
        )}
      </div>

      {/* Kolom Kanan: Deretan Bar Pertanyaan Accordion Bertanda + */}
      <div className="space-y-3 lg:col-span-7">
        {items.map((item, idx) => {
          const isOpen = openId === item.id;

          return (
            <div
              key={`${item.id}-${idx}`}
              data-gsap="faq-item"
              className={`overflow-hidden rounded-2xl border transition-all duration-300 ${
                isOpen
                  ? "border-[#0c4f82]/35 bg-white shadow-[0_14px_34px_-14px_rgba(7,44,77,0.14)]"
                  : "border-slate-200/90 bg-[#eaf0f6]/85 hover:border-[#0c4f82]/30 hover:bg-white"
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() =>
                  setOpenId((prev) => (prev === item.id ? null : item.id))
                }
                className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left sm:px-6"
              >
                <span
                  className={`text-xs font-extrabold transition-colors sm:text-sm ${
                    isOpen ? "text-[#072c4d]" : "text-slate-800"
                  }`}
                >
                  {item.question}
                </span>

                <span
                  aria-hidden="true"
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${
                    isOpen
                      ? "rotate-45 bg-[#D7AE46] text-[#04182b]"
                      : "bg-white/80 text-[#072c4d]"
                  }`}
                >
                  <svg
                    className="h-3.5 w-3.5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                </span>
              </button>

              {/* Konten Jawaban Meluncur Halus dengan Grid Rows */}
              <div
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                  isOpen
                    ? "grid-rows-[1fr] opacity-100"
                    : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="overflow-hidden">
                  <div className="border-t border-slate-100 px-5 pt-3 pb-4 text-xs leading-relaxed text-slate-600 sm:px-6 sm:text-[13px]">
                    {item.answer}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function LandingFaqSection({
  config,
}: {
  config: LandingFaqConfigData;
}) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || config.items.length === 0) return;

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

      tl.from('[data-gsap="faq-left"]', {
        x: -22,
        opacity: 0,
        duration: 0.65,
        clearProps: "transform,opacity",
      }).from(
        '[data-gsap="faq-item"]',
        {
          y: 18,
          opacity: 0,
          duration: 0.52,
          stagger: 0.07,
          clearProps: "transform,opacity",
        },
        "-=0.4",
      );
    }, el);

    return () => mm.revert();
  }, [config.items.length]);

  return (
    <section
      ref={sectionRef}
      id="bantuan"
      aria-label="Pertanyaan yang sering diajukan"
      className="relative border-t border-slate-200/80 bg-white px-4 pt-20 pb-4 sm:px-6 lg:px-8 lg:pt-24 lg:pb-6"
    >
      <div className="mx-auto max-w-6xl">
        <FaqInteractiveBlock
          heading={config.heading}
          subtitle={config.subtitle}
          items={config.items}
        />
      </div>
    </section>
  );
}
