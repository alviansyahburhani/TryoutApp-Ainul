"use client";

import {
  useEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const COL_1_LINKS = [
  { label: "Beranda", href: "#beranda" },
  { label: "Keunggulan Platform", href: "#keunggulan" },
  { label: "Cara Kerja", href: "#cara-kerja" },
  { label: "Paket Langganan", href: "#paket" },
  { label: "Galeri ABDI Institute", href: "#galeri" },
];

const COL_2_LINKS = [
  { label: "Pusat Bantuan (FAQ)", href: "#bantuan" },
  { label: "Daftar Peserta Gratis", href: "/register" },
  { label: "Masuk Akun", href: "/login" },
  { label: "Simulasi Ujian CAT", href: "/register" },
];

const BOTTOM_POLICY_LINKS = [
  { label: "Ketentuan Layanan", href: "/ketentuan-layanan" },
  { label: "Kebijakan Privasi", href: "/kebijakan-privasi" },
  { label: "Standar Simulasi CAT", href: "#keunggulan" },
  { label: "Verifikasi Pembayaran Resmi", href: "#cara-kerja" },
  { label: "Pusat Bantuan", href: "#bantuan" },
];

function ModernFooterLink({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  const inner = (
    <span className="relative inline-block overflow-hidden pb-0.5 leading-snug">
      <span className="block transition-transform duration-300 ease-out group-hover:-translate-y-full">
        {label}
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 block translate-y-full text-white transition-transform duration-300 ease-out select-none group-hover:translate-y-0"
      >
        {label}
      </span>
      <span
        aria-hidden="true"
        className="absolute bottom-0 left-0 h-[1.5px] w-full origin-left scale-x-0 bg-[#D7AE46] transition-transform duration-300 ease-out group-hover:scale-x-100"
      />
    </span>
  );

  if (href.startsWith("#")) {
    return (
      <a href={href} className="group inline-flex text-white/80">
        {inner}
      </a>
    );
  }

  return (
    <Link href={href} className="group inline-flex text-white/80">
      {inner}
    </Link>
  );
}

export function LandingFooter() {
  const footerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from('[data-gsap="footer-reveal"]', {
        y: 24,
        opacity: 0,
        duration: 0.7,
        stagger: 0.09,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: el,
          start: "top 85%",
          once: true,
        },
      });
    }, el);

    return () => mm.revert();
  }, []);

  function handlePointerMove(e: ReactPointerEvent<HTMLElement>) {
    const el = footerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--foot-x", `${e.clientX - rect.left}px`);
    el.style.setProperty("--foot-y", `${e.clientY - rect.top}px`);
  }

  return (
    <footer
      ref={footerRef}
      aria-label="Footer ABDI Institute"
      onPointerMove={handlePointerMove}
      style={
        {
          "--foot-x": "50%",
          "--foot-y": "60%",
        } as React.CSSProperties
      }
      className="group/footer relative -mt-px bg-white pt-40 pb-12 text-white sm:pt-48 sm:pb-14"
    >
      {/* ==================== KANVAS KUBAH GRADASI MELINGKAR TANPA GARIS POTONG ATAS ==================== */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute inset-x-[-24%] top-[112px] bottom-[-18%] rounded-t-[100%] bg-[radial-gradient(ellipse_at_50%_60%,#0c4f82_0%,rgba(12,79,130,0.45)_46%,rgba(12,79,130,0.08)_70%,rgba(12,79,130,0)_88%)] blur-[52px] sm:top-[128px]" />
        <div className="absolute inset-x-[-18%] top-[156px] bottom-[-25%] rounded-t-[100%] bg-[linear-gradient(180deg,#0c4f82_0%,#072c4d_44%,#04182b_100%)] blur-[36px] sm:top-[178px]" />
        <div className="absolute inset-x-0 top-[235px] bottom-0 bg-[linear-gradient(180deg,rgba(7,44,77,0)_0%,rgba(7,44,77,0.75)_34%,#072c4d_60%,#04182b_100%)] sm:top-[265px]" />

        {/* Spotlight Halus Mengikuti Kursor */}
        <div
          style={{
            background:
              "radial-gradient(380px circle at var(--foot-x) var(--foot-y), rgba(215,174,70,0.16), rgba(12,79,130,0.06) 48%, rgba(12,79,130,0) 75%)",
          }}
          className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover/footer:opacity-100"
        />

        {/* Feather Putih Murni di Batas Atas Footer agar Menyatu 100% Tanpa Garis */}
        <div className="absolute inset-x-0 top-0 h-24 bg-[linear-gradient(180deg,#ffffff_0%,#ffffff_20%,rgba(255,255,255,0)_100%)]" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Baris Utama Footer: Kiri Brand Logo & Deskripsi Singkat, Kanan Kolom Navigasi & Akses Peserta */}
        <div
          data-gsap="footer-reveal"
          className="flex flex-col justify-between gap-10 md:flex-row md:items-start"
        >
          {/* Kiri: Brand Logo ABDI Institute */}
          <div className="max-w-sm space-y-4">
            <div className="flex items-center gap-3.5">
              <Image
                src="/logo.webp"
                alt="Logo ABDI Institute"
                width={48}
                height={48}
                sizes="48px"
                className="h-12 w-12 shrink-0 rounded-full bg-[#072c4d] object-contain shadow-md ring-1 ring-white/20"
              />
              <div className="leading-tight">
                <span className="block text-xl font-black tracking-wider text-white sm:text-2xl">
                  ABDI
                </span>
                <span className="block text-[10px] font-extrabold tracking-[0.28em] text-[#D7AE46] uppercase">
                  Institute
                </span>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-white/70 sm:text-[13px]">
              Platform persiapan seleksi Kedinasan &amp; CPNS terpadu melalui
              modul pembelajaran PDF, simulasi ujian CAT berstandar nasional, dan
              bimbingan mentor.
            </p>

            {/* Kontak & Media Sosial Resmi (Tanpa Pill) */}
            <div className="flex flex-col items-start gap-2 pt-1 text-xs font-medium text-white/80">
              <a
                href="https://www.instagram.com/abdi.institute"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram resmi ABDI Institute @abdi.institute"
                className="group inline-flex items-center gap-2 transition-colors duration-200 hover:text-[#F3D77D]"
              >
                <svg
                  className="h-4 w-4 shrink-0 text-[#D7AE46] transition-colors duration-200 group-hover:text-[#F3D77D]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
                <span>abdi.institute</span>
              </a>

              <a
                href="mailto:abdi.institute7@gmail.com"
                aria-label="Email resmi ABDI Institute abdi.institute7@gmail.com"
                className="group inline-flex items-center gap-2 transition-colors duration-200 hover:text-[#F3D77D]"
              >
                <svg
                  className="h-4 w-4 shrink-0 text-[#D7AE46] transition-colors duration-200 group-hover:text-[#F3D77D]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect width="20" height="16" x="2" y="4" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
                <span>abdi.institute7@gmail.com</span>
              </a>
            </div>
          </div>

          {/* Kanan: Kolom Navigasi & Akses Peserta */}
          <div className="grid grid-cols-2 gap-10 sm:gap-16">
            <div>
              <p className="mb-3.5 text-[10px] font-extrabold tracking-[0.2em] text-[#F3D77D] uppercase">
                Navigasi
              </p>
              <ul className="space-y-3 text-xs font-semibold sm:text-sm">
                {COL_1_LINKS.map((item) => (
                  <li key={item.label}>
                    <ModernFooterLink href={item.href} label={item.label} />
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="mb-3.5 text-[10px] font-extrabold tracking-[0.2em] text-[#F3D77D] uppercase">
                Akses Peserta
              </p>
              <ul className="space-y-3 text-xs font-semibold sm:text-sm">
                {COL_2_LINKS.map((item) => (
                  <li key={item.label}>
                    <ModernFooterLink href={item.href} label={item.label} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Garis Pembatas & Kredit Developer Bersih */}
        <div
          data-gsap="footer-reveal"
          className="mt-12 border-t border-white/15 pt-6"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] font-medium text-white/70">
            {BOTTOM_POLICY_LINKS.map((link, idx) => (
              <span key={link.label} className="inline-flex items-center gap-3">
                {link.href.startsWith("/") ? (
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-[#F3D77D]"
                  >
                    {link.label}
                  </Link>
                ) : (
                  <a
                    href={link.href}
                    className="transition-colors hover:text-[#F3D77D]"
                  >
                    {link.label}
                  </a>
                )}
                {idx < BOTTOM_POLICY_LINKS.length - 1 && (
                  <span aria-hidden="true" className="text-white/20">
                    |
                  </span>
                )}
              </span>
            ))}
          </div>

          <div className="mt-5 flex flex-col justify-between gap-2 text-xs text-white/65 sm:flex-row sm:items-center">
            <p>
              &copy; {new Date().getFullYear()} ABDI Institute. Seluruh hak cipta
              dilindungi.
            </p>

            <p>
              Developed by{" "}
              <a
                href="https://alviansyah.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                title="Alvian Syah System"
                className="relative inline-block font-bold text-white transition-colors after:absolute after:bottom-0 after:left-0 after:h-[1.5px] after:w-full after:origin-left after:scale-x-0 after:bg-[#D7AE46] after:transition-transform after:duration-300 hover:text-[#F3D77D] hover:after:scale-x-100"
              >
                Alvian Syah
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
