"use client";

import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { isLifetimeDuration } from "@/components/billing/billing-types";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export type LandingPricingPlanItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  durationDays: number;
  coversAll: boolean;
  isPopular: boolean;
  modulesIncluded: number;
  tryoutsIncluded: number;
};

function formatRupiahLanding(amount: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID").format(
    Math.max(0, Math.round(amount)),
  )}`;
}

function buildPlanBullets(plan: LandingPricingPlanItem): string[] {
  const customLines = plan.description
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);

  const durationText = isLifetimeDuration(plan.durationDays)
    ? "Lifetime Access"
    : `Masa aktif penuh ${plan.durationDays} hari`;

  if (customLines.length >= 2) {
    return [durationText, ...customLines.slice(0, 4)];
  }

  const bullets: string[] = [];
  if (customLines.length === 1) {
    bullets.push(customLines[0]);
  }
  bullets.push(
    isLifetimeDuration(plan.durationDays)
      ? "Lifetime Access"
      : `Masa aktif penuh selama ${plan.durationDays} hari`,
  );

  if (plan.coversAll) {
    bullets.push("Buka seluruh bab Modul Materi PDF");
    bullets.push("Buka seluruh soal & pembahasan Simulasi CAT");
  } else {
    if (plan.modulesIncluded > 0) {
      bullets.push(`Akses ${plan.modulesIncluded} Modul Materi PDF pilihan`);
    }
    if (plan.tryoutsIncluded > 0) {
      bullets.push(`Akses ${plan.tryoutsIncluded} Paket Simulasi CAT pilihan`);
    }
  }

  bullets.push("Konsultasi langsung di ruang Chat Mentor & Admin");
  return bullets.slice(0, 5);
}

export function LandingPricingSection({
  plans,
}: {
  plans: LandingPricingPlanItem[];
}) {
  const sectionRef = useRef<HTMLElement>(null);

  // Kartu unggulan murni mengikuti pilihan tombol "Most Popular" dari Admin,
  // lalu diposisikan di tengah bila terdapat minimal 3 paket aktif.
  const { arrangedPlans, featuredPlanId } = useMemo(() => {
    if (plans.length === 0) {
      return { arrangedPlans: [] as LandingPricingPlanItem[], featuredPlanId: "" };
    }

    const popularIdx = plans.findIndex((p) => p.isPopular);
    if (popularIdx === -1) {
      return { arrangedPlans: plans, featuredPlanId: "" };
    }

    const popularPlan = plans[popularIdx];
    const chosenFeaturedId = popularPlan.id;

    if (plans.length >= 3 && popularIdx !== 1) {
      const others = plans.filter((_, idx) => idx !== popularIdx);
      const arranged = [others[0], popularPlan, ...others.slice(1)];
      return { arrangedPlans: arranged, featuredPlanId: chosenFeaturedId };
    }

    return { arrangedPlans: plans, featuredPlanId: chosenFeaturedId };
  }, [plans]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || arrangedPlans.length === 0) return;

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

      tl.from('[data-gsap="pricing-header"]', {
        y: 22,
        opacity: 0,
        duration: 0.65,
        clearProps: "transform,opacity",
      }).from(
        '[data-gsap="pricing-card"]',
        {
          y: 28,
          opacity: 0,
          duration: 0.68,
          stagger: 0.11,
          clearProps: "transform,opacity",
        },
        "-=0.38",
      );
    }, el);

    return () => mm.revert();
  }, [arrangedPlans.length]);

  return (
    <section
      ref={sectionRef}
      id="paket"
      aria-label="Pilihan paket langganan"
      className="relative px-4 py-20 sm:px-6 lg:px-8 lg:py-24"
    >
      <div className="mx-auto max-w-6xl">
        {/* Header Rata Kiri Sesuai Gambar Referensi */}
        <div data-gsap="pricing-header" className="max-w-xl">
          <h2 className="text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
            Pilih Paket Belajar Anda
          </h2>
          <p className="mt-3 text-xs leading-relaxed text-slate-600 sm:text-sm">
            Tingkatkan kesiapan ujian dengan akses terstruktur ke modul materi,
            simulasi CAT berstandar nasional, dan bimbingan belajar sesuai durasi
            kebutuhanmu.
          </p>
        </div>

        {/* Daftar Paket Real dari Database */}
        {arrangedPlans.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-slate-200 bg-white p-8 text-center text-xs font-semibold text-slate-500 shadow-2xs sm:text-sm">
            Belum ada paket langganan aktif yang dipublikasikan saat ini.
          </div>
        ) : (
          <div
            className={`mt-12 grid grid-cols-1 items-center gap-6 lg:gap-7 ${
              arrangedPlans.length === 1
                ? "mx-auto max-w-md"
                : arrangedPlans.length === 2
                  ? "mx-auto max-w-3xl md:grid-cols-2"
                  : "lg:grid-cols-3"
            }`}
          >
            {arrangedPlans.map((plan) => {
              const isFeatured = plan.id === featuredPlanId;
              const bullets = buildPlanBullets(plan);

              return (
                <article
                  key={plan.id}
                  data-gsap="pricing-card"
                  className={`relative flex flex-col justify-between overflow-hidden transition-transform duration-300 hover:-translate-y-1.5 ${
                    isFeatured
                      ? "rounded-[28px] border-2 border-[#C89B3C] bg-[linear-gradient(145deg,#FFFDF4_0%,#FCE7A2_44%,#DFB448_100%)] px-7 py-9 text-[#04182b] shadow-[0_26px_60px_-15px_rgba(215,174,70,0.45)] sm:px-9 sm:py-11"
                      : "rounded-[24px] border border-white/12 bg-[linear-gradient(160deg,#051e36_0%,#083156_58%,#0c4678_100%)] px-6 py-7 text-white shadow-[0_18px_42px_-15px_rgba(4,24,43,0.3)] sm:px-7 sm:py-8"
                  }`}
                >
                  {/* Pita Sudut MOST POPULAR pada Kartu Emas */}
                  {isFeatured && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 right-0 h-28 w-28 overflow-hidden"
                    >
                      <div className="absolute top-[26px] -right-[44px] w-[164px] rotate-45 bg-[#04182b] py-1.5 text-center text-[9.5px] font-black tracking-[0.14em] text-[#F3D77D] uppercase shadow-md ring-1 ring-[#F3D77D]/45">
                        MOST POPULAR
                      </div>
                    </div>
                  )}

                  <div>
                    {/* Harga Besar di Atas */}
                    <p
                      className={`font-black tracking-tight ${
                        isFeatured
                          ? "pr-12 text-3xl text-[#04182b] sm:text-[42px] sm:leading-none"
                          : "text-2xl text-white sm:text-3xl"
                      }`}
                    >
                      {formatRupiahLanding(plan.price)}
                    </p>

                    {/* Nama Paket */}
                    <h3
                      className={`mt-2.5 font-extrabold ${
                        isFeatured
                          ? "text-sm text-[#072c4d] sm:text-base"
                          : "text-xs text-sky-100 sm:text-sm"
                      }`}
                    >
                      {plan.name}
                    </h3>

                    {/* Daftar Poin Manfaat Paket */}
                    <ul
                      className={`mt-6 space-y-2.5 text-xs leading-relaxed ${
                        isFeatured
                          ? "font-semibold text-[#04182b]/90 sm:text-[13px]"
                          : "font-medium text-sky-100/85"
                      }`}
                    >
                      {bullets.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                              isFeatured ? "bg-[#04182b]" : "bg-[#38bdf8]"
                            }`}
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Tombol Bawah (Navy Kontras pada Kartu Emas, Putih pada Kartu Samping Biru) */}
                  <Link
                    href="/register"
                    className={`mt-8 flex w-full items-center justify-center rounded-xl text-xs font-extrabold transition duration-200 ${
                      isFeatured
                        ? "h-12 bg-[#04182b] text-[#F3D77D] shadow-md hover:bg-[#072c4d] hover:text-white"
                        : "h-10 bg-white text-[#072c4d] shadow-xs hover:bg-[#D7AE46] hover:text-[#04182b]"
                    }`}
                  >
                    Pilih Paket Ini
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
