"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LandingHeroImage } from "@/components/landing/landing-hero-image";
import { LandingHeroEditor } from "@/components/landing/landing-hero-editor";

gsap.registerPlugin(ScrollTrigger);

export function LandingHero({
  isLoggedIn,
  isAdmin,
  stats,
  heroImageUrl = "/images/hero-mentor.jpg",
  announcementText,
}: {
  isLoggedIn: boolean;
  isAdmin: boolean;
  stats: {
    modulesCount: number;
    tryoutsCount: number;
    questionsCount: number;
  };
  heroImageUrl?: string;
  announcementText?: string;
}) {
  const heroRef = useRef<HTMLElement>(null);
  const [activeImageUrl, setActiveImageUrl] = useState(heroImageUrl);

  useEffect(() => {
    setActiveImageUrl(heroImageUrl);
  }, [heroImageUrl]);

  // Animasi GSAP Hero: entrance berurutan, floating ambient glow, & parallax halus saat scroll
  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // 1. Entrance timeline saat pertama kali tampil
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      tl.from('[data-gsap="hero-image-inner"]', {
        scale: 1.08,
        x: 28,
        opacity: 0,
        duration: 1.05,
        clearProps: "transform,opacity",
      })
        .from(
          '[data-gsap="hero-title-line"]',
          {
            y: 34,
            opacity: 0,
            duration: 0.78,
            stagger: 0.11,
            clearProps: "transform,opacity",
          },
          "-=0.78",
        )
        .from(
          '[data-gsap="hero-subtitle"]',
          {
            y: 22,
            opacity: 0,
            duration: 0.65,
            clearProps: "transform,opacity",
          },
          "-=0.45",
        )
        .from(
          '[data-gsap="hero-cta-item"]',
          {
            y: 18,
            scale: 0.96,
            opacity: 0,
            duration: 0.58,
            stagger: 0.1,
            ease: "back.out(1.35)",
            clearProps: "transform,opacity",
          },
          "-=0.38",
        );

      const adminBtn = heroEl.querySelector('[data-gsap="hero-admin-btn"]');
      if (adminBtn) {
        tl.from(
          adminBtn,
          {
            y: 14,
            opacity: 0,
            duration: 0.45,
            clearProps: "transform,opacity",
          },
          "-=0.35",
        );
      }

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
      gsap.to('[data-gsap="hero-image-wrap"]', {
        y: 44,
        ease: "none",
        scrollTrigger: {
          trigger: heroEl,
          start: "top top",
          end: "bottom top",
          scrub: 1.1,
        },
      });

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

  const primaryHref = isLoggedIn ? "/dashboard" : "/register";
  const primaryLabel = isLoggedIn
    ? "Lanjut ke Dashboard"
    : "Mulai Belajar Gratis";

  const secondaryHref = isLoggedIn ? "/dashboard/billing" : "/login";
  const secondarySmallLabel = isLoggedIn
    ? "AKSES PENUH PRO"
    : "SUDAH PUNYA AKUN?";
  const secondaryBoldLabel = isLoggedIn
    ? "Lihat Paket Langganan"
    : "Masuk Sekarang";

  return (
    <section
      ref={heroRef}
      id="beranda"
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

      {/* Gambar Kanan Menyatu Halus ala Inspirasi (Dapat Diganti Admin) */}
      <div
        data-gsap="hero-image-wrap"
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-full opacity-35 sm:opacity-55 lg:w-[72%] lg:opacity-95"
      >
        <div data-gsap="hero-image-inner" className="h-full w-full">
          <LandingHeroImage primarySrc={activeImageUrl} />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-[#04182b] via-[#04182b]/80 to-transparent lg:hidden" />
      </div>

      {/* Tombol Kontrol Admin: Ganti Gambar Hero di Pojok Kanan Bawah agar Tidak Menabrak Navbar */}
      {isAdmin && (
        <div
          data-gsap="hero-admin-btn"
          className="absolute right-4 bottom-5 z-20 sm:right-8 sm:bottom-6"
        >
          <LandingHeroEditor
            currentImageUrl={activeImageUrl}
            currentAnnouncementText={announcementText}
            onUpdatedImage={(nextUrl) => setActiveImageUrl(nextUrl)}
          />
        </div>
      )}

      {/* Konten Kiri Hero (Padding Atas Lega untuk Bilah Notifikasi & Navbar Transparan) */}
      <div
        data-gsap="hero-content"
        className="relative z-10 mx-auto flex min-h-[640px] max-w-7xl items-center px-4 pt-32 pb-16 sm:px-6 lg:min-h-[710px] lg:px-8 lg:pt-36 lg:pb-20"
      >
        <div className="max-w-xl space-y-6">

          {/* Headline Tegas Bergaya Inspirasi */}
          <h1 className="text-3xl leading-[1.1] font-black tracking-tight text-white uppercase sm:text-5xl lg:text-[54px]">
            <span data-gsap="hero-title-line" className="block">
              PERSIAPAN <span className="text-sky-300/70">&mdash;</span>
            </span>
            <span data-gsap="hero-title-line" className="block">
              TERBAIK{" "}
              <span className="text-[#38bdf8]">KEDINASAN</span>
            </span>
            <span data-gsap="hero-title-line" className="block">
              &amp; CPNS IMPIAN
            </span>
          </h1>

          {/* Subjudul Ringkas & Jelas */}
          <p
            data-gsap="hero-subtitle"
            className="max-w-lg text-sm leading-relaxed font-medium text-sky-100/85 sm:text-base"
          >
            Kuasai materi TWK, TIU, dan TKP lewat modul PDF interaktif, simulasi
            ujian CAT berbasis waktu nyata, dan bimbingan langsung bersama admin
            serta mentor dalam satu platform.
          </p>

          {/* Baris Aksi Bawah: Outer Pill Orange + Inner Pill Biru Persis Gambar Referensi */}
          <div className="flex flex-wrap items-center gap-5 pt-2">
            <Link
              href={primaryHref}
              data-gsap="hero-cta-item"
              className="group inline-flex items-center rounded-full bg-[#f04e18] p-[3.5px] shadow-[0_10px_28px_rgba(240,78,24,0.42)] transition hover:bg-[#ff5e28]"
            >
              <span className="rounded-full bg-[#072c4d] px-6 py-2.5 text-xs font-extrabold text-white transition group-hover:bg-[#04182b] sm:text-sm">
                {primaryLabel}
              </span>
              <span
                aria-hidden="true"
                className="flex items-center justify-center px-3.5 text-white transition-transform group-hover:translate-x-0.5"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m6 17 5-5-5-5" />
                  <path d="m13 17 5-5-5-5" />
                </svg>
              </span>
            </Link>

            <Link
              href={secondaryHref}
              data-gsap="hero-cta-item"
              className="group flex items-center gap-3 text-left transition hover:opacity-90"
            >
              <span
                aria-hidden="true"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f04e18] text-white shadow-md transition group-hover:scale-105"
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
                <p className="text-[10px] font-extrabold tracking-wider text-orange-300 uppercase">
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
