"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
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
  const pathname = usePathname();
  const isChatPage = Boolean(pathname?.startsWith("/dashboard/chat"));

  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(isChatPage);
  const autoCollapsedByChatRef = useRef<boolean>(isChatPage);

  // Otomatis sembunyikan teks sidebar (tampilkan ikon/logo saja) saat berada di ruang Chat,
  // dan kembalikan ke normal saat berpindah keluar dari halaman Chat.
  useEffect(() => {
    if (isChatPage) {
      setIsCollapsed(true);
      autoCollapsedByChatRef.current = true;
      setMobileOpen(false);
    } else if (autoCollapsedByChatRef.current) {
      setIsCollapsed(false);
      autoCollapsedByChatRef.current = false;
    }
  }, [isChatPage]);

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
    <div className="flex min-h-screen overflow-x-clip bg-[#f8fafc] text-slate-900">
      <DashboardSidebar
        user={user}
        mobileOpen={mobileOpen}
        isCollapsed={isCollapsed}
        onCloseMobile={() => setMobileOpen(false)}
        onToggleCollapse={() => setIsCollapsed((v) => !v)}
        logoutAction={logoutAction}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardTopbar
          user={user}
          mobileOpen={mobileOpen}
          onToggleMobile={() => setMobileOpen((v) => !v)}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="min-w-0 flex-1 px-4 pt-2 pb-10 focus:outline-none sm:px-6 lg:px-7"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
