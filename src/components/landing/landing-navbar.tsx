"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";

const NAV_LINKS = [
  { href: "#beranda", label: "Beranda" },
  { href: "#program", label: "Modul & Tryout" },
  { href: "#keunggulan", label: "Keunggulan" },
  { href: "#paket", label: "Paket Pro" },
  { href: "#bantuan", label: "Bantuan" },
];

export function LandingNavbar({
  isLoggedIn,
  announcementText = "Persiapan SKD Kedinasan, CPNS & Simulasi CAT Terpadu — ABDI Institute",
}: {
  isLoggedIn: boolean;
  announcementText?: string;
}) {
  const headerRef = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [noticeVisible, setNoticeVisible] = useState(false);
  const [noticeDismissed, setNoticeDismissed] = useState(false);

  // Animasi GSAP entrance untuk Navbar saat pertama kali dimuat
  useEffect(() => {
    const headerEl = headerRef.current;
    if (!headerEl) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      tl.from('[data-gsap="nav-brand"]', {
        x: -18,
        opacity: 0,
        duration: 0.65,
        clearProps: "transform,opacity",
      })
        .from(
          '[data-gsap="nav-link"]',
          {
            y: -12,
            opacity: 0,
            duration: 0.5,
            stagger: 0.055,
            clearProps: "transform,opacity",
          },
          "-=0.45",
        )
        .from(
          '[data-gsap="nav-cta"]',
          {
            x: 18,
            opacity: 0,
            duration: 0.55,
            stagger: 0.08,
            clearProps: "transform,opacity",
          },
          "-=0.42",
        );
    }, headerEl);

    return () => mm.revert();
  }, []);

  // Animasi stagger ringan saat dropdown menu mobile dibuka
  useEffect(() => {
    if (!mobileMenuOpen || !headerRef.current) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from('[data-gsap="mobile-nav-item"]', {
        y: 10,
        opacity: 0,
        duration: 0.35,
        stagger: 0.045,
        ease: "power2.out",
        clearProps: "transform,opacity",
      });
    }, headerRef.current);

    return () => mm.revert();
  }, [mobileMenuOpen]);

  // Otomatis memunculkan bilah notifikasi dengan animasi turun halus saat pertama kali masuk
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setNoticeVisible(true);
    }, 120);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    function onScroll() {
      setScrolled((window.scrollY || 0) > 24);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const primaryCtaHref = isLoggedIn ? "/dashboard" : "/register";
  const primaryCtaLabel = isLoggedIn ? "Buka Dashboard" : "Daftar Gratis";
  const showAnnouncement = noticeVisible && !noticeDismissed && !scrolled;

  return (
    <header
      ref={headerRef}
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
        scrolled || mobileMenuOpen
          ? "border-b border-white/15 bg-[#04182b]/92 shadow-lg backdrop-blur-md"
          : "border-b border-white/15 bg-transparent"
      }`}
    >
      {/* Bilah Notifikasi Otomatis di Puncak Layar (Muncul Saat Pertama Masuk) */}
      <div
        role="region"
        aria-label="Pengumuman terbaru"
        className={`overflow-hidden bg-[#38bdf8] text-[#04182b] transition-all duration-500 ease-out ${
          showAnnouncement ? "max-h-16 opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 text-[11px] font-extrabold sm:px-6 lg:px-8">
          {/* Kiri-Tengah: Ikon Centang Info + Pesan Pengumuman + Pintasan Daftar/Tryout */}
          <div className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-x-6 gap-y-1 sm:justify-start lg:justify-center">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <svg
                className="h-3.5 w-3.5 shrink-0 fill-[#04182b] text-[#38bdf8]"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <path
                  d="m8.5 12.5 2.5 2.5 4.5-5"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="truncate">{announcementText}</span>
            </span>

            <Link
              href={isLoggedIn ? "/dashboard/tryouts" : "/register"}
              className="hidden items-center gap-1.5 underline-offset-2 transition hover:underline md:inline-flex"
            >
              <svg
                className="h-3.5 w-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
              <span>
                {isLoggedIn
                  ? "Buka Simulasi Tryout Sekarang"
                  : "Daftar Gratis & Coba Tryout CAT"}
              </span>
            </Link>
          </div>

          {/* Kanan: Pintasan Sosial / Bantuan + Tombol Tutup Notifikasi */}
          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden items-center gap-2 lg:flex">
              <span className="text-[11px] font-bold text-[#04182b]/85">
                Ikuti Kami &mdash;
              </span>
              <a
                href="#program"
                aria-label="Program Belajar"
                title="Program Belajar"
                className="flex h-5 w-5 items-center justify-center rounded-full transition hover:bg-[#04182b]/10"
              >
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  aria-hidden="true"
                >
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                </svg>
              </a>
              <a
                href="#paket"
                aria-label="Paket Langganan"
                title="Paket Langganan"
                className="flex h-5 w-5 items-center justify-center rounded-full transition hover:bg-[#04182b]/10"
              >
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 8v8" />
                  <path d="M8 12h8" />
                </svg>
              </a>
              <Link
                href={isLoggedIn ? "/dashboard/chat" : "/login"}
                aria-label="Hubungi Admin"
                title="Hubungi Admin"
                className="flex h-5 w-5 items-center justify-center rounded-full transition hover:bg-[#04182b]/10"
              >
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  aria-hidden="true"
                >
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setNoticeDismissed(true)}
              aria-label="Tutup notifikasi"
              title="Tutup notifikasi"
              className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-xs font-black text-[#04182b]/80 transition hover:bg-[#04182b]/15 hover:text-[#04182b]"
            >
              ✕
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Kiri: Brand Logo ABDI Institute (/logo.png) */}
        <Link
          href="/"
          title="ABDI Institute"
          data-gsap="nav-brand"
          className="flex shrink-0 items-center gap-3"
        >
          <img
            src="/logo.png"
            alt="Logo ABDI Institute"
            className="h-10 w-10 shrink-0 rounded-full bg-white/5 object-contain shadow-sm ring-1 ring-amber-300/45 select-none"
          />
          <div className="leading-tight">
            <span className="block text-base font-black tracking-wider text-white sm:text-lg">
              ABDI
            </span>
            <span className="block text-[9px] font-extrabold tracking-[0.26em] text-amber-300 uppercase">
              Institute
            </span>
          </div>
        </Link>

        {/* Tengah: Menu Navigasi Horizontal */}
        <nav
          aria-label="Navigasi landing page"
          className="hidden items-center gap-7 lg:flex"
        >
          {NAV_LINKS.map((item, idx) => (
            <a
              key={item.href}
              href={item.href}
              data-gsap="nav-link"
              className={`text-xs font-bold tracking-wide transition ${
                idx === 0
                  ? "text-[#38bdf8]"
                  : "text-sky-100/85 hover:text-white"
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Kanan: Link Masuk + Tombol Split-Capsule Khas Inspirasi */}
        <div className="flex items-center gap-3">
          {!isLoggedIn && (
            <Link
              href="/login"
              data-gsap="nav-cta"
              className="hidden rounded-full px-3.5 py-2 text-xs font-bold text-sky-100 transition hover:bg-white/10 hover:text-white sm:inline-flex"
            >
              Masuk
            </Link>
          )}

          <Link
            href={primaryCtaHref}
            data-gsap="nav-cta"
            className="group hidden items-center rounded-full bg-[#f04e18] p-[3px] shadow-[0_6px_18px_rgba(240,78,24,0.35)] transition hover:bg-[#ff5c24] sm:inline-flex"
          >
            <span className="rounded-full bg-[#072c4d] px-4 py-1.5 text-xs font-extrabold text-white transition group-hover:bg-[#04182b]">
              {primaryCtaLabel}
            </span>
            <span
              aria-hidden="true"
              className="flex items-center justify-center px-2.5 text-white transition-transform group-hover:translate-x-0.5"
            >
              <svg
                className="h-3.5 w-3.5"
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

          {/* Tombol Hamburger Mobile */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={mobileMenuOpen}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/8 text-white transition hover:bg-white/15 lg:hidden"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              aria-hidden="true"
            >
              {mobileMenuOpen ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              ) : (
                <>
                  <line x1="4" y1="6" x2="20" y2="6" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="18" x2="20" y2="18" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Dropdown Menu Mobile */}
      {mobileMenuOpen && (
        <div className="border-t border-white/10 bg-[#04182b] px-4 py-4 lg:hidden">
          <nav className="flex flex-col space-y-2">
            {NAV_LINKS.map((item, idx) => (
              <a
                key={item.href}
                href={item.href}
                data-gsap="mobile-nav-item"
                onClick={() => setMobileMenuOpen(false)}
                className={`rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                  idx === 0
                    ? "bg-white/10 text-[#38bdf8]"
                    : "text-sky-100/85 hover:bg-white/8 hover:text-white"
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="mt-4 flex flex-col gap-2 border-t border-white/10 pt-4">
            {!isLoggedIn && (
              <Link
                href="/login"
                data-gsap="mobile-nav-item"
                className="flex h-10 items-center justify-center rounded-xl border border-white/20 bg-white/5 text-xs font-extrabold text-white"
              >
                Masuk ke Akun
              </Link>
            )}
            <Link
              href={primaryCtaHref}
              data-gsap="mobile-nav-item"
              className="flex h-10 items-center justify-center rounded-xl bg-[#38bdf8] text-xs font-black text-[#04182b]"
            >
              {primaryCtaLabel}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
