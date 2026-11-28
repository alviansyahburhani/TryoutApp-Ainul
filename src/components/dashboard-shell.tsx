"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type DashboardUserSummary = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "PARTICIPANT";
  isPremium: boolean;
  planName: string | null;
  subscriptionDaysLeft: number | null;
  attemptCount: number;
  pendingOrdersCount: number;
  unreadChatsCount: number;
};

type NavItem = {
  href: string;
  label: string;
  badge?: number;
  adminOnly?: boolean;
  icon: ReactNode;
};

export function DashboardShell({
  user,
  logoutSlot,
  children,
}: {
  user: DashboardUserSummary;
  logoutSlot: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const initial = (user.name || user.email || "U").trim().charAt(0).toUpperCase();

  const navItems: NavItem[] = [
    {
      href: "/dashboard/modules",
      label: "Modul Materi",
      icon: (
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      ),
    },
    {
      href: "/dashboard/tryouts",
      label: "Simulasi Tryout",
      icon: (
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      ),
    },
    {
      href: "/dashboard/billing",
      label: user.role === "ADMIN" ? "Verifikasi Billing" : "Billing & Paket",
      badge: user.role === "ADMIN" ? user.pendingOrdersCount : undefined,
      icon: (
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <line x1="2" y1="10" x2="22" y2="10" />
        </svg>
      ),
    },
    {
      href: "/dashboard/chat",
      label: user.role === "ADMIN" ? "Inbox Chat Peserta" : "Konsultasi ke Mentor",
      badge: user.unreadChatsCount > 0 ? user.unreadChatsCount : undefined,
      icon: (
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      ),
    },
    {
      href: "/dashboard/users",
      label: "Kelola Peserta",
      adminOnly: true,
      icon: (
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
    },
    {
      href: "/dashboard/profile",
      label: "Pengaturan",
      icon: (
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      ),
    },
  ];

  const visibleNav = navItems.filter(
    (item) => !item.adminOnly || user.role === "ADMIN",
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-slate-900">
      {/* ==================== TOP HEADER BAR (Putih Bersih Seperti Semula) ==================== */}
      <header className="sticky top-0 z-30 flex h-20 items-center justify-between bg-[#f8fafc] px-4 sm:px-6">
        {/* Kiri: Tombol Menu Mobile + Brand Logo */}
        <div className="flex items-center gap-3 lg:w-64">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            aria-expanded={mobileOpen}
            className="cursor-pointer rounded-xl p-2 text-slate-700 hover:bg-slate-200/70 lg:hidden"
          >
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 text-xl font-extrabold text-[#08355c]"
          >
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#08355c] text-sm font-extrabold text-white shadow-sm"
            >
              TA
            </span>
            <span>Tryout App</span>
          </Link>
        </div>

        {/* Tengah: Pill Search Bar */}
        <div className="hidden max-w-md flex-1 px-4 md:block">
          <label htmlFor="dashboard-search" className="sr-only">
            Cari modul atau tryout
          </label>
          <div className="flex h-11 items-center gap-2.5 rounded-full bg-slate-200/75 px-4 transition focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0b4b7d]">
            <svg
              className="h-4 w-4 shrink-0 text-slate-500"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              id="dashboard-search"
              type="search"
              placeholder="Cari modul materi atau paket tryout..."
              className="h-full w-full bg-transparent text-xs font-medium text-slate-800 placeholder-slate-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Kanan: Ikon Aksi + Nama + Avatar */}
        <div className="flex items-center gap-2 sm:gap-4">
          <Link
            href="/dashboard/billing"
            aria-label="Status Billing dan Pembayaran"
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-200/70 hover:text-[#08355c]"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            {user.role === "ADMIN" && user.pendingOrdersCount > 0 && (
              <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f04e18] px-1 text-[10px] font-bold text-white">
                {user.pendingOrdersCount}
              </span>
            )}
          </Link>

          <Link
            href="/dashboard/chat"
            aria-label="Buka Chat Bantuan"
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-200/70 hover:text-[#08355c]"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </Link>

          <Link
            href="/dashboard/profile"
            className="flex items-center gap-2.5 rounded-full py-1 pr-1 pl-2 transition hover:bg-slate-200/60"
          >
            <div className="hidden text-right sm:block">
              <p className="text-[11px] font-medium text-slate-500">Welcome,</p>
              <p className="max-w-[130px] truncate text-xs font-bold text-slate-900">
                {user.name}
              </p>
            </div>
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#08355c] text-sm font-extrabold text-white shadow-xs"
            >
              {initial}
            </span>
          </Link>

          {logoutSlot}
        </div>
      </header>

      {/* ==================== BODY: CURVED SIDEBAR (DENGAN WARNA BIRU DAILY-ADS) + MAIN CONTENT ==================== */}
      <div className="relative flex flex-1">
        {/* Overlay Mobile */}
        {mobileOpen && (
          <div
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          />
        )}

        {/* SIDEBAR MELENGKUNG KITA DENGAN WARNA BIRU DAILY-ADS (#0b4b7d -> #072846 -> #041729) */}
        <aside
          aria-label="Menu navigasi utama"
          className={`fixed top-20 bottom-0 left-0 z-40 flex shrink-0 flex-col justify-between bg-[linear-gradient(180deg,#0c4f82_0%,#072c4d_52%,#04182b_100%)] py-6 text-white shadow-[12px_0_36px_rgba(4,24,43,0.18)] transition-all duration-200 lg:static lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"
            } ${isCollapsed
              ? "w-64 rounded-tr-[44px] px-6 lg:w-20 lg:rounded-tr-[32px] lg:px-3"
              : "w-64 rounded-tr-[44px] px-6"
            }`}
        >
          {/* Bagian Atas Sidebar */}
          <div>
            {/* Baris Atas: Tombol Kapsul Putih "Dashboard" Berdampingan dengan Tombol Hide */}
            <div
              className={`flex items-center gap-2.5 ${isCollapsed ? "lg:flex-col-reverse" : ""
                }`}
            >
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                title="Dashboard"
                aria-label="Dashboard"
                aria-current={pathname === "/dashboard" ? "page" : undefined}
                className={`flex h-11 items-center justify-center rounded-full bg-white text-sm font-bold text-[#072c4d] shadow-md transition hover:bg-sky-50 ${isCollapsed
                  ? "flex-1 gap-2.5 px-4 lg:h-11 lg:w-11 lg:flex-none lg:px-0"
                  : "flex-1 gap-2.5 px-4"
                  }`}
              >
                <svg
                  className="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  aria-hidden="true"
                >
                  <rect x="3" y="3" width="7" height="9" rx="1.5" />
                  <rect x="14" y="3" width="7" height="5" rx="1.5" />
                  <rect x="14" y="12" width="7" height="9" rx="1.5" />
                  <rect x="3" y="16" width="7" height="5" rx="1.5" />
                </svg>
                <span className={isCollapsed ? "lg:hidden" : ""}>
                  Dashboard
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setIsCollapsed((v) => !v)}
                aria-label={
                  isCollapsed
                    ? "Tampilkan teks menu sidebar"
                    : "Sembunyikan teks menu sidebar (hanya ikon)"
                }
                aria-expanded={!isCollapsed}
                title={isCollapsed ? "Perluas Sidebar" : "Sembunyikan Sidebar"}
                className="hidden h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/12 text-sky-100 transition hover:bg-white/22 hover:text-white lg:flex"
              >
                <svg
                  className={`h-5 w-5 transition-transform duration-200 ${isCollapsed ? "rotate-180" : ""
                    }`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="3" width="18" height="18" rx="3" />
                  <line x1="9" y1="3" x2="9" y2="21" />
                  <path d="m15 15-3-3 3-3" />
                </svg>
              </button>
            </div>

            {/* Daftar Navigasi */}
            <nav aria-label="Menu dashboard" className="mt-8 space-y-1.5">
              {visibleNav.map((item) => {
                const isActive = pathname?.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    title={item.label}
                    aria-label={item.label}
                    aria-current={isActive ? "page" : undefined}
                    className={`relative flex items-center rounded-xl py-2.5 text-sm font-medium transition ${isCollapsed
                      ? "justify-between px-3.5 lg:justify-center lg:px-0 lg:py-3"
                      : "justify-between px-3.5"
                      } ${isActive
                        ? "bg-[linear-gradient(90deg,#1166a8_0%,#093d6b_100%)] font-bold text-white shadow-xs ring-1 ring-sky-300/25"
                        : "text-sky-100/85 hover:bg-white/10 hover:text-white"
                      }`}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={isActive ? "text-white" : "text-sky-200/80"}
                      >
                        {item.icon}
                      </span>
                      <span className={isCollapsed ? "lg:hidden" : ""}>
                        {item.label}
                      </span>
                    </span>

                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={`rounded-full bg-[#f04e18] px-2 py-0.5 text-xs font-bold text-white ${isCollapsed
                          ? "lg:absolute lg:top-1 lg:right-1 lg:px-1.5 lg:py-0 lg:text-[10px]"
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
          </div>

          {/* Bagian Bawah Sidebar: Upgrade to Pro Card */}
          <div className="mt-8 pt-2">
            {/* Tampilan Card Penuh (Saat Sidebar Terbuka) */}
            <div
              className={`rounded-2xl border border-sky-300/15 bg-[#031221]/75 p-4 shadow-inner ${isCollapsed ? "lg:hidden" : ""
                }`}
            >
              <p className="text-sm font-bold text-white">
                {user.role === "ADMIN"
                  ? "Panel Billing Pro"
                  : user.isPremium
                    ? user.planName ?? "Pro Member Active"
                    : "Upgrade to Pro"}
              </p>
              <p className="mt-0.5 text-xs text-sky-100/75">
                {user.role === "ADMIN"
                  ? `${user.pendingOrdersCount} order menunggu`
                  : user.isPremium && user.subscriptionDaysLeft !== null
                    ? `Aktif ${user.subscriptionDaysLeft} hari tersisa`
                    : "Unlock all features"}
              </p>

              {/* Daftar Benefit dengan Ikon Check-Circle */}
              <ul className="mt-3 space-y-2 border-t border-white/10 pt-3 text-[11px] font-medium text-sky-50/95">
                <li className="flex items-start gap-2">
                  <svg
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                  <span>Full akses soal try out</span>
                </li>
                <li className="flex items-start gap-2">
                  <svg
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                  <span>Module update full akses</span>
                </li>
                <li className="flex items-start gap-2">
                  <svg
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                  <span>Bimbingan langsung dengan alumni kedinasan</span>
                </li>
              </ul>

              <Link
                href="/dashboard/billing"
                onClick={() => setMobileOpen(false)}
                className="mt-3.5 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#f04e18] px-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#d94110]"
              >
                <svg
                  className="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
                  <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
                  <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
                  <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
                </svg>
                <span>
                  {user.role === "ADMIN"
                    ? "Kelola Billing"
                    : user.isPremium
                      ? "Perpanjang Pro"
                      : "Upgrade Now"}
                </span>
              </Link>
            </div>

            {/* Tampilan Hanya Ikon Roket Oranye (Saat Sidebar Di-Hide di Desktop) */}
            <div
              className={`hidden flex-col items-center ${isCollapsed ? "lg:flex" : ""
                }`}
            >
              <Link
                href="/dashboard/billing"
                title={user.isPremium ? "Perpanjang Pro" : "Upgrade to Pro"}
                aria-label={user.isPremium ? "Perpanjang Pro" : "Upgrade to Pro"}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f04e18] text-white shadow-sm transition hover:bg-[#d94110]"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
                  <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
                  <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
                  <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
                </svg>
              </Link>
            </div>
          </div>
        </aside>

        {/* ==================== MAIN CONTENT AREA ==================== */}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 px-4 pt-2 pb-12 focus:outline-none sm:px-8 lg:px-10"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
