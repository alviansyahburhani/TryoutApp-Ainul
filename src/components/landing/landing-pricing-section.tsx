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
  modulesIncluded: number;
  tryoutsIncluded: number;
  popularityCount: number;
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

  // Tentukan kartu unggulan berdasarkan jumlah transaksi/langganan real tertinggi,
  // lalu posisikan di tengah bila terdapat minimal 3 paket agar persis seperti layout referensi.
  const { arrangedPlans, featuredPlanId } = useMemo(() => {
    if (plans.length === 0) {
      return { arrangedPlans: [] as LandingPricingPlanItem[], featuredPlanId: "" };
    }

    let bestIdx = plans.length >= 2 ? 1 : 0;
    let maxPop = -1;
    plans.forEach((p, idx) => {
      if (p.popularityCount > maxPop) {
        maxPop = p.popularityCount;
        bestIdx = idx;
      }
    });
    // Bila semua paket belum memiliki transaksi (0), utamakan kartu tengah (index 1) saat ada >=2 paket
    if (maxPop === 0 && plans.length >= 2) {
      bestIdx = 1;
    }

    const chosenFeaturedId = plans[bestIdx].id;

    if (plans.length >= 3 && bestIdx !== 1) {
      const copy = [...plans];
      const [featuredItem] = copy.splice(bestIdx, 1);
      copy.splice(1, 0, featuredItem);
      return { arrangedPlans: copy, featuredPlanId: chosenFeaturedId };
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
                  className={`flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1.5 ${
                    isFeatured
                      ? "rounded-[28px] border border-slate-300/90 bg-white px-7 py-9 text-slate-900 shadow-[0_26px_60px_-18px_rgba(7,44,77,0.18)] sm:px-9 sm:py-11"
                      : "rounded-[24px] border border-white/12 bg-[linear-gradient(160deg,#051e36_0%,#083156_58%,#0c4678_100%)] px-6 py-7 text-white shadow-[0_18px_42px_-15px_rgba(4,24,43,0.3)] sm:px-7 sm:py-8"
                  }`}
                >
                  <div>
                    {/* Harga Besar di Atas */}
                    <p
                      className={`font-black tracking-tight ${
                        isFeatured
                          ? "text-3xl text-[#072c4d] sm:text-[42px] sm:leading-none"
                          : "text-2xl text-white sm:text-3xl"
                      }`}
                    >
                      {formatRupiahLanding(plan.price)}
                    </p>

                    {/* Nama Paket + Penanda Populer */}
                    <h3
                      className={`mt-2.5 font-extrabold ${
                        isFeatured
                          ? "text-sm text-slate-900 sm:text-base"
                          : "text-xs text-sky-100 sm:text-sm"
                      }`}
                    >
                      {plan.name}
                      {isFeatured ? " (Paling Populer)" : ""}
                    </h3>

                    {/* Daftar Poin Manfaat Paket */}
                    <ul
                      className={`mt-6 space-y-2.5 text-xs leading-relaxed ${
                        isFeatured
                          ? "font-medium text-slate-600 sm:text-[13px]"
                          : "font-medium text-sky-100/85"
                      }`}
                    >
                      {bullets.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                              isFeatured ? "bg-[#072c4d]" : "bg-[#38bdf8]"
                            }`}
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Tombol Bawah (Gelap pada Kartu Tengah Putih, Putih pada Kartu Samping Biru) */}
                  <Link
                    href="/register"
                    className={`mt-8 flex w-full items-center justify-center rounded-xl text-xs font-extrabold transition duration-200 ${
                      isFeatured
                        ? "h-12 bg-[#072c4d] text-white shadow-sm hover:bg-[#D7AE46] hover:text-[#04182b]"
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
