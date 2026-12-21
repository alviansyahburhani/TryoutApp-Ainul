"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { DashboardTopbar } from "@/components/dashboard/topbar";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import {
  ProfileCompletionModal,
  type ProfileModalInitialValues,
} from "@/components/profile-completion-modal";

export type DashboardUserSummary = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "PARTICIPANT";
  isPremium: boolean;
  isProfileComplete?: boolean;
  gender?: "MALE" | "FEMALE" | null;
  whatsapp?: string | null;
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
  const router = useRouter();
  const pathname = usePathname();
  const isChatPage = Boolean(pathname?.startsWith("/dashboard/chat"));
  const isProfilePage = Boolean(pathname?.startsWith("/dashboard/profile"));

  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(isChatPage);
  const [prevIsChatPage, setPrevIsChatPage] = useState<boolean>(isChatPage);
  const [autoCollapsedByChat, setAutoCollapsedByChat] =
    useState<boolean>(isChatPage);

  // Otomatis sembunyikan teks sidebar (tampilkan ikon/logo saja) saat berada di ruang Chat,
  // dan kembalikan ke normal saat berpindah keluar dari halaman Chat.
  if (isChatPage !== prevIsChatPage) {
    setPrevIsChatPage(isChatPage);
    if (isChatPage) {
      setIsCollapsed(true);
      setAutoCollapsedByChat(true);
      setMobileOpen(false);
    } else if (autoCollapsedByChat) {
      setIsCollapsed(false);
      setAutoCollapsedByChat(false);
    }
  }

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

  // Pop-Up Pengingat Lengkapi Data Diri (muncul 1x setiap sesi login baru jika profil belum lengkap)
  const [localProfileDone, setLocalProfileDone] = useState(false);
  const [showProfileReminder, setShowProfileReminder] = useState(false);

  const needsProfileCompletion =
    user.role === "PARTICIPANT" &&
    user.isProfileComplete === false &&
    !localProfileDone;

  useEffect(() => {
    if (!needsProfileCompletion || isProfilePage) return;

    const timer = window.setTimeout(() => {
      try {
        // Jangan tumpuk di atas modal klaim tryout gratis (?claim=...)
        const params = new URLSearchParams(window.location.search);
        if (params.has("claim")) return;

        const storageKey = `abdi_profile_prompt_dismissed_${user.id}`;
        if (window.sessionStorage.getItem(storageKey) === "1") return;

        setShowProfileReminder(true);
      } catch {
        // Abaikan jika browser memblokir sessionStorage
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [needsProfileCompletion, isProfilePage, pathname, user.id]);

  function handleDismissProfileReminder() {
    try {
      window.sessionStorage.setItem(
        `abdi_profile_prompt_dismissed_${user.id}`,
        "1",
      );
    } catch {
      // Abaikan jika storage diblokir
    }
    setShowProfileReminder(false);
  }

  const initialModalValues: ProfileModalInitialValues = {
    name: user.name === "Peserta" ? "" : user.name,
    gender: user.gender ?? "",
    whatsappLocal: user.whatsapp?.startsWith("62")
      ? user.whatsapp.slice(2)
      : (user.whatsapp ?? ""),
    domicile: user.domicile ?? "",
    institution: user.institution ?? "",
  };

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

      {showProfileReminder && needsProfileCompletion && !isProfilePage && (
        <ProfileCompletionModal
          mode="session-reminder"
          initialValues={initialModalValues}
          onClose={handleDismissProfileReminder}
          onCompleted={() => {
            setLocalProfileDone(true);
            setShowProfileReminder(false);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
