"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { DashboardUserSummary } from "@/components/dashboard-shell";

type SubNavItem = {
  href: string;
  label: string;
  badge?: number;
  exact?: boolean;
};

type NavItem = {
  href: string;
  label: string;
  exact?: boolean;
  badge?: number;
  adminOnly?: boolean;
  icon: ReactNode;
  children?: SubNavItem[];
};

/**
 * Lengkungan cekung mulus (inverted radius) berwarna putih halaman (#f8fafc)
 * di sudut kanan atas & kanan bawah tab aktif agar menyatu mulus tanpa garis batas ke area konten.
 */
function ActiveWhiteCurveCutouts() {
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 14 14"
        className="pointer-events-none absolute -top-3.5 right-0 z-10 h-3.5 w-3.5 text-white lg:text-[#f8fafc]"
      >
        <path d="M14 0 L14 14 L0 14 A14 14 0 0 0 14 0 Z" fill="currentColor" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 14 14"
        className="pointer-events-none absolute right-0 -bottom-3.5 z-10 h-3.5 w-3.5 -scale-y-100 text-white lg:text-[#f8fafc]"
      >
        <path d="M14 0 L14 14 L0 14 A14 14 0 0 0 14 0 Z" fill="currentColor" />
      </svg>
    </>
  );
}

export function DashboardSidebar({
  user,
  mobileOpen,
  isCollapsed,
  onCloseMobile,
  onToggleCollapse,
  logoutAction,
}: {
  user: DashboardUserSummary;
  mobileOpen: boolean;
  isCollapsed: boolean;
  onCloseMobile: () => void;
  onToggleCollapse: () => void;
  logoutAction: () => Promise<void>;
}) {
  const pathname = usePathname();
  const isBillingRoute = Boolean(pathname?.startsWith("/dashboard/billing"));
  const isLandingRoute = Boolean(pathname?.startsWith("/dashboard/landing"));
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({
    "/dashboard/billing": isBillingRoute,
    "/dashboard/landing": isLandingRoute,
  });
  const [liveUnreadCount, setLiveUnreadCount] = useState<number | null>(null);

  useEffect(() => {
    if (isBillingRoute) {
      setExpandedMenus((prev) => ({ ...prev, "/dashboard/billing": true }));
    }
  }, [isBillingRoute]);

  useEffect(() => {
    if (isLandingRoute) {
      setExpandedMenus((prev) => ({ ...prev, "/dashboard/landing": true }));
    }
  }, [isLandingRoute]);

  useEffect(() => {
    setLiveUnreadCount(null);
  }, [user.unreadChatsCount]);

  useEffect(() => {
    function handleUnreadSync(e: Event) {
      const detail = (e as CustomEvent<{ totalUnread?: number }>).detail;
      if (detail && typeof detail.totalUnread === "number") {
        setLiveUnreadCount(detail.totalUnread);
      }
    }
    window.addEventListener("tryout:unread-sync", handleUnreadSync);
    return () =>
      window.removeEventListener("tryout:unread-sync", handleUnreadSync);
  }, []);

  const effectiveTotalUnread =
    liveUnreadCount !== null ? liveUnreadCount : user.unreadChatsCount;

  const navItems: NavItem[] = [
    {
      href: "/dashboard",
      label: "Dashboard",
      exact: true,
      icon: (
        <svg
          className="h-[18px] w-[18px] shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
          <path d="M9.5 21v-6h5v6" />
        </svg>
      ),
    },
    {
      href: "/dashboard/modules",
      label: "Modul Materi",
      icon: (
        <svg
          className="h-[18px] w-[18px] shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      ),
    },
    {
      href: "/dashboard/tryouts",
      label: "Simulasi Tryout",
      icon: (
        <svg
          className="h-[18px] w-[18px] shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      ),
    },
    {
      href: "/dashboard/leaderboard",
      label: "Peringkat Tryout",
      adminOnly: true,
      icon: (
        <svg
          className="h-[18px] w-[18px] shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M8 21h8" />
          <path d="M12 17v4" />
          <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
          <path d="M17 5h3a2 2 0 0 1 0 4h-3" />
          <path d="M7 5H4a2 2 0 0 0 0 4h3" />
        </svg>
      ),
    },
    {
      href: "/dashboard/billing",
      label: user.role === "ADMIN" ? "Verifikasi Billing" : "Billing & Paket",
      badge: user.role === "ADMIN" ? user.pendingOrdersCount : undefined,
      icon: (
        <svg
          className="h-[18px] w-[18px] shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="2" y="5" width="20" height="14" rx="2.5" />
          <line x1="2" y1="10" x2="22" y2="10" />
        </svg>
      ),
      children:
        user.role === "ADMIN"
          ? [
              {
                href: "/dashboard/billing",
                label: "Verifikasi & Invoice",
                badge:
                  user.pendingOrdersCount > 0
                    ? user.pendingOrdersCount
                    : undefined,
                exact: true,
              },
              {
                href: "/dashboard/billing/paket",
                label: "Paket Langganan",
              },
              {
                href: "/dashboard/billing/rekening",
                label: "Rekening & QRIS",
              },
              {
                href: "/dashboard/billing/beri-paket",
                label: "Beri Paket Langsung",
              },
            ]
          : [
              {
                href: "/dashboard/billing",
                label: "Pilihan Paket",
                exact: true,
              },
              {
                href: "/dashboard/billing/aktif",
                label: "Paket Aktif Saya",
              },
              {
                href: "/dashboard/billing/invoice",
                label: "Pesanan & Invoice",
              },
            ],
    },
    {
      href: "/dashboard/chat",
      label:
        user.role === "ADMIN" ? "Inbox Chat Peserta" : "Chat & Konsultasi",
      badge: effectiveTotalUnread > 0 ? effectiveTotalUnread : undefined,
      icon: (
        <svg
          className="h-[18px] w-[18px] shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      ),
    },
    {
      href: "/dashboard/users",
      label: "Data Pengguna",
      adminOnly: true,
      icon: (
        <svg
          className="h-[18px] w-[18px] shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
    },
    {
      href: "/dashboard/landing",
      label: "Kelola Landing",
      adminOnly: true,
      icon: (
        <svg
          className="h-[18px] w-[18px] shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <line x1="3" y1="9" x2="21" y2="9" />
          <line x1="9" y1="20" x2="9" y2="9" />
        </svg>
      ),
      children: [
        {
          href: "/dashboard/landing",
          label: "Kelola Hero",
          exact: true,
        },
        {
          href: "/dashboard/landing/cara-kerja",
          label: "Cara Kerja",
        },
        {
          href: "/dashboard/landing/galeri",
          label: "Galeri",
        },
        {
          href: "/dashboard/landing/faq",
          label: "Kelola FAQ",
        },
      ],
    },
    {
      href: "/dashboard/profile",
      label: "Pengaturan",
      icon: (
        <svg
          className="h-[18px] w-[18px] shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      ),
    },
  ];

  const visibleNav = navItems.filter(
    (item) => !item.adminOnly || user.role === "ADMIN",
  );

  return (
    <>
      {/* Backdrop Gelap Halus Saat Drawer Mobile Terbuka */}
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        aria-label="Menu navigasi utama"
        className={`fixed inset-y-0 left-0 z-50 flex shrink-0 flex-col justify-between bg-[linear-gradient(180deg,#0c4f82_0%,#072c4d_55%,#05203a_100%)] text-white transition-[width,transform] duration-200 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } ${isCollapsed ? "w-56 lg:w-[68px]" : "w-56"}`}
      >
        {/* ================= 1. HEADER BRAND LOGO + TOGGLE HIDE ================= */}
        <div
          className={`flex shrink-0 items-center border-b border-white/10 px-3 ${
            isCollapsed
              ? "h-[84px] justify-between gap-2 lg:h-28 lg:flex-col lg:justify-center lg:gap-2.5 lg:px-0"
              : "h-[84px] justify-between gap-2"
          }`}
        >
          <Link
            href="/dashboard"
            onClick={onCloseMobile}
            title="ABDI Institute"
            aria-label="ABDI Institute — Ke Halaman Utama Dashboard"
            className={`flex min-w-0 items-center ${
              isCollapsed ? "flex-1 lg:flex-none" : "flex-1"
            }`}
          >
            {/* Logo penuh (ikon + tulisan ABDI Institute) diperbesar penuh mengisi lebar ruang header */}
            <span
              className={`flex w-full items-center justify-center overflow-hidden rounded-2xl bg-white px-2 py-1 shadow-sm transition hover:brightness-98 ${
                isCollapsed ? "lg:hidden" : ""
              }`}
            >
              <img
                src="/logo-sidebar.webp"
                alt="ABDI Institute"
                width={240}
                height={120}
                className="h-[58px] w-full scale-[1.12] object-contain select-none"
              />
            </span>

            {/* Ikon logo bulat saat sidebar dilipat sempit di layar desktop */}
            {isCollapsed && (
              <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white p-0.5 shadow-sm lg:flex">
                <img
                  src="/logo.webp"
                  alt="ABDI Institute"
                  width={44}
                  height={44}
                  className="h-full w-full rounded-full object-contain select-none"
                />
              </span>
            )}
          </Link>

          {/* Tombol Lipat / Perluas Sidebar (Desktop lg) */}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={
              isCollapsed
                ? "Perluas teks menu sidebar"
                : "Sembunyikan teks sidebar (tampilkan ikon saja)"
            }
            aria-expanded={!isCollapsed}
            title={isCollapsed ? "Perluas Sidebar" : "Kecilkan Sidebar"}
            className="hidden h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-sky-100/85 transition hover:bg-white/15 hover:text-white lg:flex"
          >
            <svg
              className="h-[18px] w-[18px]"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="3"
                y="3.5"
                width="18"
                height="17"
                rx="3.8"
                stroke="currentColor"
                strokeWidth="2.2"
              />
              <path
                d="M6.8 3.5H10V20.5H6.8C4.70132 20.5 3 18.7987 3 16.7V7.3C3 5.20132 4.70132 3.5 6.8 3.5Z"
                fill="currentColor"
              />
            </svg>
          </button>

          {/* Tombol Tutup Drawer (Mobile < lg) */}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-sky-200 hover:bg-white/12 hover:text-white lg:hidden"
          >
            ✕
          </button>
        </div>

        {/* ================= 2. DAFTAR MENU UTAMA & SUB-BAB ================= */}
        <nav
          aria-label="Menu dashboard"
          className="min-h-0 flex-1 space-y-1.5 overflow-x-hidden overflow-y-auto py-5"
        >
          {visibleNav.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : Boolean(pathname?.startsWith(item.href));

            // Render Menu dengan Sub-Bab (Billing / Kelola Landing)
            if (item.children && item.children.length > 0) {
              const isMenuExpanded = Boolean(expandedMenus[item.href]);

              return (
                <div key={item.href}>
                  {/* Saat Sidebar Terlipat (Desktop lg): menjadi Link langsung berikon bulat jika aktif */}
                  {isCollapsed ? (
                    <Link
                      href={item.href}
                      onClick={onCloseMobile}
                      title={item.label}
                      aria-label={item.label}
                      aria-current={isActive ? "page" : undefined}
                      className={`group relative flex items-center transition-all duration-200 ${
                        isActive
                          ? "ml-2.5 rounded-l-full bg-white py-1.5 pr-3 pl-1.5 text-[#072c4d] lg:ml-2 lg:bg-[#f8fafc] lg:pr-1.5"
                          : "mx-2.5 rounded-xl py-1.5 pr-2.5 pl-1.5 text-sky-100/85 hover:bg-white/10 hover:text-white lg:mx-auto lg:w-10 lg:justify-center lg:px-0"
                      }`}
                    >
                      {isActive && <ActiveWhiteCurveCutouts />}

                      <span
                        aria-hidden="true"
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
                          isActive
                            ? "bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] text-[#04182b] shadow-[0_4px_12px_rgba(215,174,70,0.42)]"
                            : "text-sky-200/85 group-hover:text-white"
                        }`}
                      >
                        {item.icon}
                      </span>

                      <span
                        className={`ml-2.5 truncate text-xs tracking-wide lg:hidden ${
                          isActive
                            ? "font-extrabold text-[#072c4d]"
                            : "font-semibold"
                        }`}
                      >
                        {item.label}
                      </span>

                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="ml-auto rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-1.5 py-0.5 text-[10px] font-black text-[#04182b] lg:absolute lg:top-1 lg:right-1.5 lg:ml-0 lg:px-1 lg:py-0 lg:text-[9px]">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedMenus((prev) => ({
                            ...prev,
                            [item.href]: !prev[item.href],
                          }))
                        }
                        aria-expanded={isMenuExpanded}
                        className={`group relative flex cursor-pointer items-center justify-between text-left transition-all duration-200 ${
                          isActive
                            ? "ml-2.5 w-[calc(100%-0.625rem)] rounded-l-full bg-white py-1.5 pr-3 pl-1.5 text-[#072c4d] lg:bg-[#f8fafc]"
                            : "mx-2.5 w-[calc(100%-1.25rem)] rounded-xl py-1.5 pr-2.5 pl-1.5 text-sky-100/85 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        {isActive && <ActiveWhiteCurveCutouts />}

                        <span className="flex min-w-0 items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
                              isActive
                                ? "bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] text-[#04182b] shadow-[0_4px_12px_rgba(215,174,70,0.42)]"
                                : "text-sky-200/85 group-hover:text-white"
                            }`}
                          >
                            {item.icon}
                          </span>
                          <span
                            className={`truncate text-xs tracking-wide ${
                              isActive
                                ? "font-extrabold text-[#072c4d]"
                                : "font-semibold"
                            }`}
                          >
                            {item.label}
                          </span>
                        </span>

                        <span className="flex shrink-0 items-center gap-1">
                          {item.badge !== undefined && item.badge > 0 && (
                            <span className="rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-1.5 py-0.5 text-[10px] font-black text-[#04182b]">
                              {item.badge}
                            </span>
                          )}
                          <svg
                            aria-hidden="true"
                            className={`h-3.5 w-3.5 transition-transform duration-200 ${
                              isMenuExpanded ? "rotate-180" : ""
                            } ${
                              isActive ? "text-[#072c4d]" : "text-sky-200/80"
                            }`}
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.3"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="m6 9 6 6 6-6"
                            />
                          </svg>
                        </span>
                      </button>

                      {/* Daftar Sub-Bab di Atas Dasar Biru */}
                      {isMenuExpanded && (
                        <div
                          className={`mr-2.5 ml-7 space-y-0.5 border-l border-sky-300/25 pl-3 ${
                            isActive ? "mt-3.5 mb-2" : "mt-1.5 mb-1"
                          }`}
                        >
                          {item.children.map((sub) => {
                            const subActive = sub.exact
                              ? pathname === sub.href ||
                                pathname === "/dashboard/billing/verifikasi" ||
                                pathname === "/dashboard/billing/pilihan"
                              : pathname === sub.href;

                            return (
                              <Link
                                key={sub.href}
                                href={sub.href}
                                onClick={onCloseMobile}
                                aria-current={subActive ? "page" : undefined}
                                className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[11px] transition ${
                                  subActive
                                    ? "bg-white/16 font-extrabold text-white ring-1 ring-white/15"
                                    : "font-medium text-sky-100/75 hover:bg-white/8 hover:text-white"
                                }`}
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  <span
                                    aria-hidden="true"
                                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                      subActive
                                        ? "bg-[#F3D77D] shadow-[0_0_6px_rgba(243,215,125,0.65)]"
                                        : "bg-sky-300/40"
                                    }`}
                                  />
                                  <span className="truncate">{sub.label}</span>
                                </span>

                                {sub.badge !== undefined && sub.badge > 0 && (
                                  <span className="ml-1 shrink-0 rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-1.5 py-0.5 text-[9px] font-black text-[#04182b]">
                                    {sub.badge}
                                  </span>
                                )}
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            }

            // Render Item Menu Tunggal dengan Tab Putih Lengkung & Lingkaran Ikon Aktif
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                title={item.label}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                className={`group relative flex items-center justify-between transition-all duration-200 ${
                  isActive
                    ? isCollapsed
                      ? "ml-2.5 rounded-l-full bg-white py-1.5 pr-3 pl-1.5 text-[#072c4d] lg:ml-2 lg:bg-[#f8fafc] lg:pr-1.5"
                      : "ml-2.5 rounded-l-full bg-white py-1.5 pr-3 pl-1.5 text-[#072c4d] lg:bg-[#f8fafc]"
                    : isCollapsed
                      ? "mx-2.5 rounded-xl py-1.5 pr-2.5 pl-1.5 text-sky-100/85 hover:bg-white/10 hover:text-white lg:mx-auto lg:w-10 lg:justify-center lg:px-0"
                      : "mx-2.5 rounded-xl py-1.5 pr-2.5 pl-1.5 text-sky-100/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                {isActive && <ActiveWhiteCurveCutouts />}

                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
                      isActive
                        ? "bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] text-[#04182b] shadow-[0_4px_12px_rgba(215,174,70,0.42)]"
                        : "text-sky-200/85 group-hover:text-white"
                    }`}
                  >
                    {item.icon}
                  </span>

                  <span
                    className={`truncate text-xs tracking-wide ${
                      isCollapsed ? "lg:hidden" : ""
                    } ${
                      isActive
                        ? "font-extrabold text-[#072c4d]"
                        : "font-semibold"
                    }`}
                  >
                    {item.label}
                  </span>
                </span>

                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`shrink-0 rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-1.5 py-0.5 text-[10px] font-black text-[#04182b] ${
                      isCollapsed
                        ? "lg:absolute lg:top-1 lg:right-1.5 lg:px-1 lg:py-0 lg:text-[9px]"
                        : ""
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* ================= 3. BAGIAN BAWAH: HANYA TOMBOL KELUAR (LOGOUT) ================= */}
        <div className="shrink-0 border-t border-white/10 p-2.5">
          <form action={logoutAction}>
            <button
              type="submit"
              title="Keluar dari akun"
              aria-label="Keluar dari akun"
              className={`group flex w-full cursor-pointer items-center rounded-xl py-1.5 text-xs font-bold text-sky-100/85 transition hover:bg-red-500/90 hover:text-white ${
                isCollapsed
                  ? "gap-2.5 px-1.5 lg:justify-center lg:px-0"
                  : "gap-2.5 px-1.5"
              }`}
            >
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sky-200/85 transition group-hover:bg-white/15 group-hover:text-white"
              >
                <svg
                  className="h-[18px] w-[18px]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </span>
              <span
                className={`tracking-wide uppercase ${
                  isCollapsed ? "lg:hidden" : ""
                }`}
              >
                Keluar
              </span>
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
