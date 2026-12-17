"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LandingHeroImage } from "@/components/landing/landing-hero-image";
import { LandingSlidePillButton } from "@/components/landing/landing-slide-pill-button";
import {
  DEFAULT_HERO_TEXT,
  sanitizeHeroLine1,
  type LandingHeroTextConfig,
} from "@/lib/landing-defaults";

gsap.registerPlugin(ScrollTrigger);

export function LandingHero({
  heroImageUrl = "",
  heroText = DEFAULT_HERO_TEXT,
}: {
  heroImageUrl?: string;
  heroText?: LandingHeroTextConfig;
}) {
  const heroRef = useRef<HTMLElement>(null);
  const hasHeroImage = Boolean(heroImageUrl.trim());

  // Animasi GSAP Hero: entrance berurutan, floating ambient glow, & parallax halus saat scroll
  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // 1. Entrance timeline berbasis GPU transform (tanpa me-reset opacity teks LCP yang sudah ter-render SSR)
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      const imageInner = heroEl.querySelector('[data-gsap="hero-image-inner"]');
      if (imageInner) {
        tl.from(imageInner, {
          scale: 1.05,
          x: 20,
          duration: 0.9,
          clearProps: "transform",
        });
      }

      tl.from(
        '[data-gsap="hero-title-line"]',
        {
          y: 20,
          duration: 0.65,
          stagger: 0.08,
          clearProps: "transform",
        },
        imageInner ? "-=0.7" : 0,
      )
        .from(
          '[data-gsap="hero-subtitle"]',
          {
            y: 14,
            duration: 0.55,
            clearProps: "transform",
          },
          "-=0.45",
        )
        .from(
          '[data-gsap="hero-cta-item"]',
          {
            y: 12,
            scale: 0.97,
            duration: 0.5,
            stagger: 0.08,
            ease: "back.out(1.3)",
            clearProps: "transform",
          },
          "-=0.38",
        );

      // 2. Ambient glow breathing loop
      gsap.to('[data-gsap="hero-glow-1"]', {
        x: 24,
        y: 18,
        scale: 1.08,
        duration: 7,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      gsap.to('[data-gsap="hero-glow-2"]', {
        x: -22,
        y: -16,
        scale: 1.1,
        duration: 8.5,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });

      // 3. Parallax lembut saat pengguna mulai scroll ke bawah
      const imageWrap = heroEl.querySelector('[data-gsap="hero-image-wrap"]');
      if (imageWrap) {
        gsap.to(imageWrap, {
          y: 44,
          ease: "none",
          scrollTrigger: {
            trigger: heroEl,
            start: "top top",
            end: "bottom top",
            scrub: 1.1,
          },
        });
      }

      gsap.to('[data-gsap="hero-content"]', {
        y: -18,
        ease: "none",
        scrollTrigger: {
          trigger: heroEl,
          start: "top top",
          end: "bottom top",
          scrub: 1.1,
        },
      });
    }, heroEl);

    return () => mm.revert();
  }, []);

  const primaryHref = "/register";
  const primaryLabel = "Mulai Belajar Gratis";

  const secondaryHref = "/login";
  const secondarySmallLabel = "SUDAH PUNYA AKUN?";
  const secondaryBoldLabel = "Masuk Sekarang";

  return (
    <section
      ref={heroRef}
      id="beranda"
      data-dark-section="true"
      aria-label="Pengenalan ABDI Institute"
      className="relative min-h-[640px] overflow-hidden bg-[linear-gradient(125deg,#04182b_0%,#072c4d_52%,#0c4f82_100%)] text-white lg:min-h-[710px]"
    >
      {/* Cahaya Ambient Biru Lembut */}
      <div
        data-gsap="hero-glow-1"
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-28 h-[420px] w-[420px] rounded-full bg-[#1166a8]/35 blur-3xl"
      />
      <div
        data-gsap="hero-glow-2"
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-[#38bdf8]/15 blur-3xl"
      />

      {/* Gambar Kanan Real dari Admin (Kosong = Latar Biru Polos) */}
      {hasHeroImage && (
        <div
          data-gsap="hero-image-wrap"
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-full opacity-35 sm:opacity-55 lg:w-[72%] lg:opacity-95"
        >
          <div data-gsap="hero-image-inner" className="h-full w-full">
            <LandingHeroImage primarySrc={heroImageUrl} />
          </div>
          <div className="absolute inset-0 bg-gradient-to-r from-[#04182b] via-[#04182b]/80 to-transparent lg:hidden" />
        </div>
      )}

      {/* Konten Kiri Hero (Padding Atas & Bawah Lega untuk Navbar Transparan & Kartu Materi Mengambang) */}
      <div
        data-gsap="hero-content"
        className="relative z-10 mx-auto flex min-h-[640px] max-w-7xl items-center px-4 pt-32 pb-24 sm:px-6 lg:min-h-[720px] lg:px-8 lg:pt-36 lg:pb-28"
      >
        <div className="max-w-xl space-y-6">

          {/* Headline Tegas Bergaya Inspirasi (Dapat Dikustomisasi dari Kelola Hero) */}
          <h1 className="text-3xl leading-[1.1] font-black tracking-tight text-white uppercase sm:text-5xl lg:text-[54px]">
            <span data-gsap="hero-title-line" className="block">
              {sanitizeHeroLine1(heroText.line1) || DEFAULT_HERO_TEXT.line1}{" "}
              <span className="text-sky-300/70">&mdash;</span>
            </span>
            <span data-gsap="hero-title-line" className="block">
              {heroText.line2Prefix.trim()}
              {heroText.line2Prefix.trim() && heroText.line2Highlight.trim()
                ? " "
                : ""}
              {heroText.line2Highlight.trim() && (
                <span className="text-[#38bdf8]">
                  {heroText.line2Highlight.trim()}
                </span>
              )}
            </span>
            <span data-gsap="hero-title-line" className="block">
              {heroText.line3.trim() || DEFAULT_HERO_TEXT.line3}
            </span>
          </h1>

          {/* Subjudul Ringkas & Jelas */}
          <p
            data-gsap="hero-subtitle"
            className="max-w-lg text-sm leading-relaxed font-medium text-sky-100/85 sm:text-base"
          >
            {heroText.subtitle.trim() || DEFAULT_HERO_TEXT.subtitle}
          </p>

          {/* Baris Aksi Bawah: Outer Pill Emas Logo + Inner Pill Biru yang Bergeser ke Kanan Saat Diklik */}
          <div className="flex flex-wrap items-center gap-5 pt-2">
            <LandingSlidePillButton
              href={primaryHref}
              label={primaryLabel}
              size="lg"
              dataGsap="hero-cta-item"
            />

            <Link
              href={secondaryHref}
              data-gsap="hero-cta-item"
              className="group flex items-center gap-3 text-left transition hover:opacity-90"
            >
              <span
                aria-hidden="true"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] text-[#04182b] shadow-[0_8px_20px_rgba(215,174,70,0.32)] transition group-hover:scale-105 group-hover:brightness-105"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                  <polyline points="10 17 15 12 10 7" />
                  <line x1="15" y1="12" x2="3" y2="12" />
                </svg>
              </span>
              <div>
                <p className="text-[10px] font-extrabold tracking-wider text-[#F3D77D] uppercase">
                  {secondarySmallLabel}
                </p>
                <p className="text-sm font-extrabold text-white">
                  {secondaryBoldLabel}
                </p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
