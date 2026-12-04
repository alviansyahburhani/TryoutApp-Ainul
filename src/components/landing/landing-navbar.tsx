"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import gsap from "gsap";
import { LandingSlidePillButton } from "@/components/landing/landing-slide-pill-button";

const NAV_LINKS = [
  { href: "#beranda", label: "Beranda" },
  { href: "#program", label: "Modul & Tryout" },
  { href: "#keunggulan", label: "Keunggulan" },
  { href: "#paket", label: "Paket Pro" },
  { href: "#galeri", label: "Galeri" },
  { href: "#bantuan", label: "Bantuan" },
];

export function LandingNavbar({
  announcementText = "Persiapan SKD Kedinasan, CPNS & Simulasi CAT Terpadu — ABDI Institute",
}: {
  announcementText?: string;
}) {
  const headerRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const activeBarRef = useRef<HTMLSpanElement>(null);
  const manualScrollLockUntilRef = useRef<number>(0);

  const [activeHref, setActiveHref] = useState<string>("#beranda");
  const [scrolled, setScrolled] = useState(false);
  const [onLightSurface, setOnLightSurface] = useState(false);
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

  // Sinkronisasi posisi garis indikator aktif pada menu Navbar dengan GSAP
  const syncActiveIndicator = useCallback((href: string, immediate = false) => {
    const linkEl = linkRefs.current[href];
    const barEl = activeBarRef.current;
    if (!linkEl || !barEl) return;

    const targetX = linkEl.offsetLeft;
    const targetW = linkEl.offsetWidth;

    if (immediate) {
      gsap.set(barEl, { x: targetX, width: targetW, opacity: 1 });
    } else {
      gsap.to(barEl, {
        x: targetX,
        width: targetW,
        opacity: 1,
        duration: 0.38,
        ease: "power3.out",
      });
    }
  }, []);

  const activeHrefRef = useRef<string>(activeHref);

  useEffect(() => {
    activeHrefRef.current = activeHref;
    syncActiveIndicator(activeHref, false);
  }, [activeHref, syncActiveIndicator]);

  useEffect(() => {
    function onScroll() {
      const y = window.scrollY || 0;
      setScrolled(y > 24);

      const darkSections = document.querySelectorAll<HTMLElement>(
        '[data-dark-section="true"]',
      );
      if (darkSections.length > 0) {
        let overDark = false;
        darkSections.forEach((sec) => {
          const rect = sec.getBoundingClientRect();
          if (rect.top <= 48 && rect.bottom >= 48) {
            overDark = true;
          }
        });
        setOnLightSurface(!overDark);
      } else {
        setOnLightSurface(y > 560);
      }

      // Scroll-spy otomatis mengikuti section yang sedang dilihat di layar
      if (Date.now() > manualScrollLockUntilRef.current) {
        let currentSection = "#beranda";
        for (const navItem of NAV_LINKS) {
          const id = navItem.href.slice(1);
          const secEl = document.getElementById(id);
          if (secEl) {
            const rect = secEl.getBoundingClientRect();
            if (rect.top <= 165) {
              currentSection = navItem.href;
            }
          }
        }
        setActiveHref((prev) =>
          prev === currentSection ? prev : currentSection,
        );
      }
    }

    function onResize() {
      onScroll();
      syncActiveIndicator(activeHrefRef.current, true);
    }

    onScroll();
    syncActiveIndicator(activeHrefRef.current, true);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [syncActiveIndicator]);

  function handleNavClick(e: MouseEvent<HTMLAnchorElement>, href: string) {
    if (!href.startsWith("#")) return;
    const targetEl = document.getElementById(href.slice(1));
    if (!targetEl) return;

    e.preventDefault();
    setMobileMenuOpen(false);
    manualScrollLockUntilRef.current = Date.now() + 750;
    setActiveHref(href);

    const topOffset = href === "#beranda" ? 0 : 72;
    const targetTop =
      targetEl.getBoundingClientRect().top + window.scrollY - topOffset;

    window.scrollTo({
      top: Math.max(0, targetTop),
      behavior: "smooth",
    });
    window.history.replaceState(null, "", href);
  }

  const primaryCtaHref = "/register";
  const primaryCtaLabel = "Daftar Gratis";
  const showAnnouncement =
    Boolean(announcementText?.trim()) &&
    noticeVisible &&
    !noticeDismissed &&
    !scrolled;
  const isGlassActive = scrolled || mobileMenuOpen;
  const useDarkText = isGlassActive && onLightSurface;

  const headerGlassClass = !isGlassActive
    ? "border-b border-white/15 bg-transparent"
    : onLightSurface
      ? "border-b border-white/80 bg-white/60 shadow-[0_8px_32px_rgba(7,44,77,0.08),inset_0_1px_0_rgba(255,255,255,0.88)] backdrop-blur-xl backdrop-saturate-180"
      : "border-b border-white/22 bg-white/10 shadow-[0_8px_32px_rgba(4,24,43,0.18),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-xl backdrop-saturate-180";

  return (
    <header
      ref={headerRef}
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${headerGlassClass}`}
    >
      {/* Bilah Notifikasi Otomatis di Puncak Layar (Muncul Saat Pertama Masuk) */}
      <div
        role="region"
        aria-label="Pengumuman terbaru"
        className={`overflow-hidden bg-[#38bdf8] text-[#04182b] transition-all duration-500 ease-out ${showAnnouncement ? "max-h-16 opacity-100" : "max-h-0 opacity-0"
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
              href="/register"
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
              <span>Daftar Gratis &amp; Coba Tryout CAT</span>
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
                href="/login"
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
            className={`h-10 w-10 shrink-0 rounded-full object-contain shadow-sm select-none ${useDarkText
                ? "bg-[#072c4d] ring-1 ring-[#072c4d]/20"
                : "bg-white/5 ring-1 ring-[#D7AE46]/55"
              }`}
          />
          <div className="leading-tight">
            <span
              className={`block text-base font-black tracking-wider transition-colors duration-300 sm:text-lg ${useDarkText ? "text-[#072c4d]" : "text-white"
                }`}
            >
              ABDI
            </span>
            <span
              className={`block text-[9px] font-extrabold tracking-[0.26em] uppercase transition-colors duration-300 ${useDarkText ? "text-[#B88928]" : "text-[#F3D77D]"
                }`}
            >
              Institute
            </span>
          </div>
        </Link>

        {/* Tengah: Menu Navigasi Interaktif (Tanpa Pill Latar, Garis Aktif Meluncur + Slot-Roll) */}
        <nav
          aria-label="Navigasi landing page"
          className="relative hidden items-center gap-7 lg:flex"
        >
          {/* Garis Indikator Aktif Emas Logo yang Meluncur Antar-Section */}
          <span
            ref={activeBarRef}
            aria-hidden="true"
            style={{ opacity: 0 }}
            className="pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-[linear-gradient(90deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)]"
          />

          {NAV_LINKS.map((item) => {
            const isActive = activeHref === item.href;
            return (
              <a
                key={item.href}
                ref={(el) => {
                  linkRefs.current[item.href] = el;
                }}
                href={item.href}
                data-gsap="nav-link"
                onClick={(e) => handleNavClick(e, item.href)}
                className={`group relative z-10 py-1.5 text-xs font-bold tracking-wide transition-colors duration-200 ${
                  isActive
                    ? useDarkText
                      ? "text-[#072c4d]"
                      : "text-white"
                    : useDarkText
                      ? "text-slate-600 hover:text-[#072c4d]"
                      : "text-sky-100/80 hover:text-white"
                }`}
              >
                <span className="relative block overflow-hidden leading-snug">
                  <span className="block transition-transform duration-300 ease-out group-hover:-translate-y-full">
                    {item.label}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`absolute inset-0 block translate-y-full font-extrabold transition-transform duration-300 ease-out group-hover:translate-y-0 ${
                      useDarkText ? "text-[#072c4d]" : "text-white"
                    }`}
                  >
                    {item.label}
                  </span>
                </span>
              </a>
            );
          })}
        </nav>

        {/* Kanan: Link Masuk + Tombol Split-Capsule Khas Inspirasi */}
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            data-gsap="nav-cta"
            className={`hidden rounded-full px-3.5 py-2 text-xs font-bold transition sm:inline-flex ${useDarkText
                ? "text-[#072c4d] hover:bg-[#072c4d]/8"
                : "text-sky-100 hover:bg-white/12 hover:text-white"
              }`}
          >
            Masuk
          </Link>

          <LandingSlidePillButton
            href={primaryCtaHref}
            label={primaryCtaLabel}
            size="sm"
            dataGsap="nav-cta"
            className="hidden sm:inline-flex"
          />

          {/* Tombol Hamburger Mobile */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={mobileMenuOpen}
            className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border transition lg:hidden ${useDarkText
                ? "border-slate-300/80 bg-white/70 text-[#072c4d] hover:bg-white"
                : "border-white/20 bg-white/10 text-white hover:bg-white/18"
              }`}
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

      {/* Dropdown Menu Mobile (Efek Frosted Glass) */}
      {mobileMenuOpen && (
        <div
          className={`px-4 py-4 backdrop-blur-2xl backdrop-saturate-180 lg:hidden ${useDarkText
              ? "border-t border-slate-200/70 bg-white/80"
              : "border-t border-white/15 bg-[#072c4d]/72"
            }`}
        >
          <nav className="flex flex-col space-y-2">
            {NAV_LINKS.map((item) => {
              const isActive = activeHref === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  data-gsap="mobile-nav-item"
                  onClick={(e) => handleNavClick(e, item.href)}
                  className={`rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                    isActive
                      ? useDarkText
                        ? "bg-[#072c4d]/10 text-[#072c4d]"
                        : "bg-white/14 text-white"
                      : useDarkText
                        ? "text-slate-700 hover:bg-slate-900/5 hover:text-[#072c4d]"
                        : "text-sky-100/85 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div
            className={`mt-4 flex flex-col gap-2 border-t pt-4 ${useDarkText ? "border-slate-200/80" : "border-white/15"
              }`}
          >
            <Link
              href="/login"
              data-gsap="mobile-nav-item"
              className={`flex h-10 items-center justify-center rounded-xl border text-xs font-extrabold ${useDarkText
                  ? "border-slate-300 bg-white/75 text-[#072c4d]"
                  : "border-white/25 bg-white/10 text-white"
                }`}
            >
              Masuk ke Akun
            </Link>
            <Link
              href={primaryCtaHref}
              data-gsap="mobile-nav-item"
              className="flex h-10 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] text-xs font-black text-[#04182b] shadow-sm"
            >
              {primaryCtaLabel}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}