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
  badge?: number;
  adminOnly?: boolean;
  icon: ReactNode;
  children?: SubNavItem[];
};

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
  const [billingExpanded, setBillingExpanded] = useState(isBillingRoute);

  useEffect(() => {
    if (isBillingRoute) {
      setBillingExpanded(true);
    }
  }, [isBillingRoute]);

  const navItems: NavItem[] = [
    {
      href: "/dashboard/modules",
      label: "Modul Materi",
      icon: (
        <svg
          className="h-5 w-5 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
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
          className="h-5 w-5 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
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
        <svg
          className="h-5 w-5 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <rect x="2" y="5" width="20" height="14" rx="2" />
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
                label: "Riwayat Invoice",
              },
            ],
    },
    {
      href: "/dashboard/chat",
      label:
        user.role === "ADMIN" ? "Inbox Chat Peserta" : "Konsultasi ke Mentor",
      badge: user.unreadChatsCount > 0 ? user.unreadChatsCount : undefined,
      icon: (
        <svg
          className="h-5 w-5 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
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
          className="h-5 w-5 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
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
        <svg
          className="h-5 w-5 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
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
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        aria-label="Menu navigasi utama"
        className={`fixed top-20 bottom-0 left-0 z-40 flex shrink-0 flex-col justify-between overflow-y-auto bg-[linear-gradient(180deg,#0c4f82_0%,#072c4d_52%,#04182b_100%)] py-6 text-white shadow-[12px_0_36px_rgba(4,24,43,0.18)] transition-all duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } ${
          isCollapsed
            ? "w-64 rounded-tr-[44px] px-6 lg:w-20 lg:rounded-tr-[32px] lg:px-3"
            : "w-64 rounded-tr-[44px] px-6"
        }`}
      >
        {/* Bagian Atas Sidebar: Tombol Dashboard + Hide & Daftar Menu */}
        <div>
          <div
            className={`flex items-center gap-2.5 ${
              isCollapsed ? "lg:flex-col-reverse" : ""
            }`}
          >
            <Link
              href="/dashboard"
              onClick={onCloseMobile}
              title="Dashboard"
              aria-label="Dashboard"
              aria-current={pathname === "/dashboard" ? "page" : undefined}
              className={`flex h-11 items-center justify-center rounded-full bg-white text-sm font-bold text-[#072c4d] shadow-md transition hover:bg-sky-50 ${
                isCollapsed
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
              <span className={isCollapsed ? "lg:hidden" : ""}>Dashboard</span>
            </Link>

            <button
              type="button"
              onClick={onToggleCollapse}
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
                className={`h-5 w-5 transition-transform duration-200 ${
                  isCollapsed ? "rotate-180" : ""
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

          <nav aria-label="Menu dashboard" className="mt-8 space-y-1.5">
            {visibleNav.map((item) => {
              const isActive = pathname?.startsWith(item.href);

              // Jika item memiliki Sub-Bab (khusus Admin Verifikasi Billing)
              if (item.children && item.children.length > 0) {
                return (
                  <div key={item.href}>
                    {/* Mode Sidebar Terlipat (Desktop lg): tetap berupa Link langsung ke /dashboard/billing */}
                    {isCollapsed ? (
                      <Link
                        href={item.href}
                        onClick={onCloseMobile}
                        title={item.label}
                        aria-label={item.label}
                        aria-current={isActive ? "page" : undefined}
                        className={`relative flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition lg:justify-center lg:px-0 lg:py-3 ${
                          isActive
                            ? "bg-[linear-gradient(90deg,#1166a8_0%,#093d6b_100%)] font-bold text-white shadow-xs ring-1 ring-sky-300/25"
                            : "text-sky-100/85 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <span
                            aria-hidden="true"
                            className={
                              isActive ? "text-white" : "text-sky-200/80"
                            }
                          >
                            {item.icon}
                          </span>
                          <span className="lg:hidden">{item.label}</span>
                        </span>

                        {item.badge !== undefined && item.badge > 0 && (
                          <span className="rounded-full bg-[#f04e18] px-2 py-0.5 text-xs font-bold text-white lg:absolute lg:top-1 lg:right-1 lg:px-1.5 lg:py-0 lg:text-[10px]">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setBillingExpanded((v) => !v)}
                          aria-expanded={billingExpanded}
                          className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                            isActive
                              ? "bg-[linear-gradient(90deg,#1166a8_0%,#093d6b_100%)] font-bold text-white shadow-xs ring-1 ring-sky-300/25"
                              : "text-sky-100/85 hover:bg-white/10 hover:text-white"
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <span
                              aria-hidden="true"
                              className={
                                isActive ? "text-white" : "text-sky-200/80"
                              }
                            >
                              {item.icon}
                            </span>
                            <span>{item.label}</span>
                          </span>

                          <span className="flex items-center gap-1.5">
                            {item.badge !== undefined && item.badge > 0 && (
                              <span className="rounded-full bg-[#f04e18] px-2 py-0.5 text-xs font-bold text-white">
                                {item.badge}
                              </span>
                            )}
                            <svg
                              aria-hidden="true"
                              className={`h-4 w-4 text-sky-200 transition-transform duration-200 ${
                                billingExpanded ? "rotate-180" : ""
                              }`}
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.2"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="m6 9 6 6 6-6"
                              />
                            </svg>
                          </span>
                        </button>

                        {billingExpanded && (
                          <div className="mt-1.5 ml-5 space-y-1 border-l border-sky-300/25 pl-3">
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
                                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs transition ${
                                    subActive
                                      ? "bg-white/16 font-extrabold text-white ring-1 ring-sky-300/20"
                                      : "font-medium text-sky-100/75 hover:bg-white/8 hover:text-white"
                                  }`}
                                >
                                  <span className="flex items-center gap-2">
                                    <span
                                      aria-hidden="true"
                                      className={`h-1.5 w-1.5 rounded-full ${
                                        subActive
                                          ? "bg-[#f04e18]"
                                          : "bg-sky-300/40"
                                      }`}
                                    />
                                    <span>{sub.label}</span>
                                  </span>

                                  {sub.badge !== undefined && sub.badge > 0 && (
                                    <span className="rounded-full bg-[#f04e18] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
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

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onCloseMobile}
                  title={item.label}
                  aria-label={item.label}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative flex items-center rounded-xl py-2.5 text-sm font-medium transition ${
                    isCollapsed
                      ? "justify-between px-3.5 lg:justify-center lg:px-0 lg:py-3"
                      : "justify-between px-3.5"
                  } ${
                    isActive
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
                      className={`rounded-full bg-[#f04e18] px-2 py-0.5 text-xs font-bold text-white ${
                        isCollapsed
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

        {/* Bagian Bawah Sidebar: Tombol Logout (Keluar) */}
        <div className="mt-8 border-t border-white/12 pt-4">
          <form action={logoutAction}>
            <button
              type="submit"
              title="Keluar dari akun"
              aria-label="Keluar dari akun"
              className={`flex w-full cursor-pointer items-center rounded-xl bg-white/8 py-2.5 text-sm font-bold text-sky-100 transition hover:bg-red-500/90 hover:text-white ${
                isCollapsed
                  ? "justify-start gap-3 px-3.5 lg:justify-center lg:px-0 lg:py-3"
                  : "justify-start gap-3 px-3.5"
              }`}
            >
              <svg
                className="h-5 w-5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span className={isCollapsed ? "lg:hidden" : ""}>Keluar</span>
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
