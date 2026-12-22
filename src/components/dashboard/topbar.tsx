"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { DashboardUserSummary } from "@/components/dashboard-shell";
import { AccountStatusPopover } from "@/components/dashboard/account-status-popover";

type BreadcrumbSegment = {
  label: string;
  href?: string;
  isBadge?: boolean;
};

type DynamicDetailMeta = {
  pathname: string;
  category?: string;
  title: string;
};

function prettifySlugFallback(slug: string): string {
  return decodeURIComponent(slug)
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function DashboardTopbar({
  user,
  mobileOpen,
  onToggleMobile,
}: {
  user: DashboardUserSummary;
  mobileOpen: boolean;
  onToggleMobile: () => void;
}) {
  const pathname = usePathname() || "/dashboard";
  const [hiddenOnScroll, setHiddenOnScroll] = useState(false);
  const [detailMeta, setDetailMeta] = useState<DynamicDetailMeta | null>(null);

  // Hilangkan Topbar secara mulus begitu pengguna mulai melakukan scroll pada halaman,
  // dan tampilkan kembali saat kembali ke bagian atas halaman.
  useEffect(() => {
    function handleWindowScroll() {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      setHiddenOnScroll(y > 16);
    }

    handleWindowScroll();
    window.addEventListener("scroll", handleWindowScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleWindowScroll);
  }, []);

  // Reset visibilitas Topbar saat berpindah halaman
  useEffect(() => {
    setHiddenOnScroll(false);
  }, [pathname]);

  // Dengarkan metadata judul detail dari halaman Modul [slug] maupun Tryout [slug]
  useEffect(() => {
    function handleBreadcrumbMeta(e: Event) {
      const detail = (e as CustomEvent<DynamicDetailMeta>).detail;
      if (detail?.title && detail?.pathname) {
        setDetailMeta(detail);
      }
    }
    window.addEventListener("tryout:breadcrumb", handleBreadcrumbMeta);
    return () =>
      window.removeEventListener("tryout:breadcrumb", handleBreadcrumbMeta);
  }, []);

  const { backHref, segments } = useMemo((): {
    backHref: string | null;
    segments: BreadcrumbSegment[];
  } => {
    const isAdmin = user.role === "ADMIN";

    // 1. Halaman Utama Dashboard
    if (pathname === "/dashboard") {
      return {
        backHref: null,
        segments: [{ label: "Dashboard" }],
      };
    }

    // 2. Halaman Billing & Sub-Bab Billing
    if (pathname.startsWith("/dashboard/billing")) {
      const parentLabel = isAdmin ? "Verifikasi Billing" : "Billing & Paket";
      const subSlug =
        pathname.replace("/dashboard/billing", "").replace(/^\//, "") || "";

      let subLabel = isAdmin ? "Verifikasi & Invoice" : "Pilihan Paket";
      if (isAdmin) {
        if (subSlug === "paket") subLabel = "Paket Langganan";
        else if (subSlug === "rekening") subLabel = "Rekening & QRIS";
        else if (subSlug === "beri-paket") subLabel = "Beri Paket Langsung";
      } else {
        if (subSlug === "aktif") subLabel = "Paket Aktif Saya";
        else if (subSlug === "invoice") subLabel = "Pesanan & Invoice";
      }

      return {
        backHref: "/dashboard",
        segments: [
          { label: "Dashboard", href: "/dashboard" },
          { label: parentLabel, href: "/dashboard/billing" },
          { label: subLabel },
        ],
      };
    }

    // 3. Halaman Modul Materi & Detail Modul [slug]
    if (pathname === "/dashboard/modules") {
      return {
        backHref: "/dashboard",
        segments: [
          { label: "Dashboard", href: "/dashboard" },
          { label: "Modul Pembelajaran" },
        ],
      };
    }
    if (pathname.startsWith("/dashboard/modules/")) {
      const slug = pathname.slice("/dashboard/modules/".length);
      const matched = detailMeta?.pathname === pathname ? detailMeta : null;
      const items: BreadcrumbSegment[] = [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Modul Pembelajaran", href: "/dashboard/modules" },
      ];
      if (matched?.category) {
        items.push({ label: matched.category, isBadge: true });
      }
      items.push({ label: matched?.title || prettifySlugFallback(slug) });
      return {
        backHref: "/dashboard/modules",
        segments: items,
      };
    }

    // 4. Halaman Simulasi Tryout & Ruang CAT [slug]
    if (pathname === "/dashboard/tryouts") {
      return {
        backHref: "/dashboard",
        segments: [
          { label: "Dashboard", href: "/dashboard" },
          { label: "Simulasi Tryout" },
        ],
      };
    }
    if (pathname.startsWith("/dashboard/tryouts/")) {
      const slug = pathname.slice("/dashboard/tryouts/".length);
      const matched = detailMeta?.pathname === pathname ? detailMeta : null;
      const items: BreadcrumbSegment[] = [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Simulasi Tryout", href: "/dashboard/tryouts" },
      ];
      if (matched?.category) {
        items.push({ label: matched.category, isBadge: true });
      }
      items.push({ label: matched?.title || prettifySlugFallback(slug) });
      return {
        backHref: "/dashboard/tryouts",
        segments: items,
      };
    }

    // 5. Halaman Ruang Chat Terpadu
    if (pathname.startsWith("/dashboard/chat")) {
      return {
        backHref: "/dashboard",
        segments: [
          { label: "Dashboard", href: "/dashboard" },
          {
            label: isAdmin ? "Inbox Chat Peserta" : "Chat & Konsultasi",
          },
        ],
      };
    }

    // 5B. Halaman Pemantauan Peringkat Tryout (Admin)
    if (pathname.startsWith("/dashboard/leaderboard")) {
      return {
        backHref: "/dashboard",
        segments: [
          { label: "Dashboard", href: "/dashboard" },
          { label: "Peringkat Tryout" },
        ],
      };
    }

    // 6. Halaman Data Pengguna (Admin)
    if (pathname.startsWith("/dashboard/users")) {
      return {
        backHref: "/dashboard",
        segments: [
          { label: "Dashboard", href: "/dashboard" },
          { label: "Data Pengguna" },
        ],
      };
    }

    // 7. Halaman Kelola Landing Page & Sub-Bab (Admin)
    if (pathname.startsWith("/dashboard/landing")) {
      const subSlug =
        pathname.replace("/dashboard/landing", "").replace(/^\//, "") || "";
      let subLabel = "Kelola Hero";
      if (subSlug === "cara-kerja") subLabel = "Cara Kerja";
      else if (subSlug === "galeri") subLabel = "Galeri";
      else if (subSlug === "faq") subLabel = "Kelola FAQ";

      return {
        backHref: "/dashboard",
        segments: [
          { label: "Dashboard", href: "/dashboard" },
          { label: "Kelola Landing", href: "/dashboard/landing" },
          { label: subLabel },
        ],
      };
    }

    // 7. Halaman Pengaturan Profil
    if (pathname.startsWith("/dashboard/profile")) {
      return {
        backHref: "/dashboard",
        segments: [
          { label: "Dashboard", href: "/dashboard" },
          { label: "Pengaturan Profil" },
        ],
      };
    }

    return {
      backHref: "/dashboard",
      segments: [{ label: "Dashboard", href: "/dashboard" }],
    };
  }, [pathname, user.role, detailMeta]);

  const shouldHide = hiddenOnScroll && !mobileOpen;

  return (
    <header
      className={`sticky top-0 z-30 flex h-16 items-center justify-between gap-3 bg-[#f8fafc]/95 px-4 backdrop-blur-xs transition-all duration-300 ease-out sm:px-6 lg:px-7 ${
        shouldHide
          ? "pointer-events-none -translate-y-full opacity-0"
          : "translate-y-0 opacity-100"
      }`}
    >
      {/* Kiri Khusus Mobile (< lg): Tombol Hamburger + Logo Ringkas */}
      <div className="flex shrink-0 items-center gap-2.5 lg:hidden">
        <button
          type="button"
          onClick={onToggleMobile}
          aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
          aria-expanded={mobileOpen}
          className="cursor-pointer rounded-xl p-2 text-slate-700 hover:bg-slate-200/70"
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          >
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        <Link
          href="/dashboard"
          aria-label="ABDI Institute — Dashboard"
          className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[#072c4d] p-0.5 shadow-2xs ring-1 ring-[#D7AE46]/45"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.webp"
            alt="Logo ABDI Institute"
            width={32}
            height={32}
            className="h-full w-full rounded-full object-contain"
          />
        </Link>
      </div>

      {/* Kiri-Tengah: Navigasi Breadcrumb Dinamis */}
      <div className="flex min-w-0 flex-1 items-center">
        <nav
          aria-label="Breadcrumb"
          className="flex min-w-0 items-center gap-2 text-xs font-bold text-slate-600"
        >
          {backHref && (
            <Link
              href={backHref}
              title="Kembali ke halaman sebelumnya"
              aria-label="Kembali ke halaman sebelumnya"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:border-[#072c4d] hover:bg-sky-50 hover:text-[#072c4d]"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 19l-7-7 7-7"
                />
              </svg>
            </Link>
          )}

          <div className="hidden min-w-0 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-1.5 shadow-2xs sm:flex">
            {segments.map((seg, idx) => {
              const isLast = idx === segments.length - 1;
              return (
                <div
                  key={`${seg.label}-${idx}`}
                  className="flex min-w-0 items-center gap-1.5"
                >
                  {idx > 0 && (
                    <span
                      aria-hidden="true"
                      className="shrink-0 text-slate-300"
                    >
                      /
                    </span>
                  )}

                  {seg.isBadge ? (
                    <span className="shrink-0 rounded-md bg-[#D7AE46]/20 px-2 py-0.5 text-[11px] font-extrabold text-[#9A701C] uppercase">
                      {seg.label}
                    </span>
                  ) : seg.href && !isLast ? (
                    <Link
                      href={seg.href}
                      className="shrink-0 text-slate-500 transition hover:text-[#072c4d]"
                    >
                      {seg.label}
                    </Link>
                  ) : (
                    <span className="max-w-[200px] truncate font-extrabold text-[#072c4d] md:max-w-[300px] xl:max-w-[440px]">
                      {seg.label}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <span className="truncate rounded-xl border border-slate-200/90 bg-white px-3 py-1.5 font-extrabold text-[#072c4d] shadow-2xs sm:hidden">
            {segments[segments.length - 1]?.label}
          </span>
        </nav>
      </div>

      {/* Kanan: Ikon Aksi + Popover Welcome, User */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <Link
          href="/dashboard/billing"
          aria-label="Status Billing dan Pembayaran"
          className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-200/70 hover:text-[#08355c]"
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          {user.role === "ADMIN" && user.pendingOrdersCount > 0 && (
            <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-1 text-[10px] font-black text-[#04182b]">
              {user.pendingOrdersCount}
            </span>
          )}
        </Link>

        <Link
          href="/dashboard/chat"
          aria-label="Buka Chat Bantuan"
          className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-200/70 hover:text-[#08355c]"
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </Link>

        <AccountStatusPopover user={user} />
      </div>
    </header>
  );
}
