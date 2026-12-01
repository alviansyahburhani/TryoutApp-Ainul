"use client";

import { useEffect, useState, type ReactNode } from "react";
import { DashboardTopbar } from "@/components/dashboard/topbar";
import { DashboardSidebar } from "@/components/dashboard/sidebar";

export type DashboardUserSummary = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "PARTICIPANT";
  isPremium: boolean;
  institution?: string | null;
  domicile?: string | null;
  planName: string | null;
  planDurationDays: number | null;
  subscriptionStartsAt: string | null;
  subscriptionEndsAt: string | null;
  subscriptionDaysLeft: number | null;
  attemptCount: number;
  pendingOrdersCount: number;
  unreadChatsCount: number;
  moduleCategories?: string[];
  tryoutCategories?: string[];
};

export function DashboardShell({
  user,
  logoutAction,
  children,
}: {
  user: DashboardUserSummary;
  logoutAction: () => Promise<void>;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Dengarkan sinyal dari Ruang Ujian CAT agar sidebar otomatis mengecil (collapse) saat peserta mulai mengerjakan soal
  useEffect(() => {
    function handleSidebarControl(e: Event) {
      const detail = (e as CustomEvent<{ collapsed?: boolean }>).detail;
      if (typeof detail?.collapsed === "boolean") {
        setIsCollapsed(detail.collapsed);
      }
      setMobileOpen(false);
    }
    window.addEventListener("tryout:sidebar", handleSidebarControl);
    return () =>
      window.removeEventListener("tryout:sidebar", handleSidebarControl);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc] text-slate-900">
      <DashboardTopbar
        user={user}
        mobileOpen={mobileOpen}
        onToggleMobile={() => setMobileOpen((v) => !v)}
      />

      <div className="relative flex flex-1">
        <DashboardSidebar
          user={user}
          mobileOpen={mobileOpen}
          isCollapsed={isCollapsed}
          onCloseMobile={() => setMobileOpen(false)}
          onToggleCollapse={() => setIsCollapsed((v) => !v)}
          logoutAction={logoutAction}
        />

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
