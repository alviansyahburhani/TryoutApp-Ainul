"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  changeUserRoleAction,
  forceLogoutUserDevicesAction,
  grantManualPremiumAction,
  revokePremiumAction,
  toggleBanUserAction,
  unlockUserLoginAction,
} from "@/app/actions/user-admin-actions";
import { grantPlanDirectlyByAdminAction } from "@/app/actions/billing-admin-actions";
import {
  downloadUsersCsv,
  type AdminManagedUserItem,
  type UsersSummaryData,
} from "@/components/users/user-admin-helpers";
import { UsersSummaryCards } from "@/components/users/users-summary-cards";
import { UsersDirectoryTableSection } from "@/components/users/users-directory-table";
import {
  GrantProModal,
  type SelectableAdminPlan,
} from "@/components/users/grant-pro-modal";
import { UserDetailModal } from "@/components/users/user-detail-modal";

export type {
  AdminManagedUserItem,
  LatestActivityReason,
  UserAttemptRecord,
  UserOrderRecord,
  UserSubscriptionRecord,
  UsersSummaryData,
} from "@/components/users/user-admin-helpers";

const ITEMS_PER_PAGE = 5;

export function UsersManagementClient({
  currentAdminId,
  users,
  summary,
  availablePlans = [],
}: {
  currentAdminId: string;
  users: AdminManagedUserItem[];
  summary: UsersSummaryData;
  availablePlans?: SelectableAdminPlan[];
}) {
  const router = useRouter();

  const [activeRoleTab, setActiveRoleTab] = useState<"PARTICIPANT" | "ADMIN">(
    "PARTICIPANT",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [planFilter, setPlanFilter] = useState<"ALL" | "PRO" | "FREE">("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "ACTIVE" | "LOCKED_OR_BANNED"
  >("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [grantModalUser, setGrantModalUser] =
    useState<AdminManagedUserItem | null>(null);

  const [isBusy, setIsBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const selectedUser = useMemo(
    () => users.find((u) => u.id === selectedUserId) ?? null,
    [users, selectedUserId],
  );

  const participantsList = useMemo(
    () =>
      users
        .filter((u) => u.role === "PARTICIPANT")
        .sort((a, b) => b.latestActivityMs - a.latestActivityMs),
    [users],
  );

  const adminsList = useMemo(
    () =>
      users
        .filter((u) => u.role === "ADMIN")
        .sort((a, b) => b.latestActivityMs - a.latestActivityMs),
    [users],
  );

  const filteredList = useMemo(() => {
    const baseList =
      activeRoleTab === "PARTICIPANT" ? participantsList : adminsList;
    const q = searchQuery.trim().toLowerCase();

    return baseList.filter((u) => {
      if (activeRoleTab === "PARTICIPANT") {
        if (planFilter === "PRO" && !u.isPremium) return false;
        if (planFilter === "FREE" && u.isPremium) return false;
      }

      if (statusFilter === "ACTIVE" && (u.isBanned || u.isCurrentlyLocked)) {
        return false;
      }
      if (
        statusFilter === "LOCKED_OR_BANNED" &&
        !u.isBanned &&
        !u.isCurrentlyLocked
      ) {
        return false;
      }

      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.whatsapp ?? "").toLowerCase().includes(q) ||
        (u.institution ?? "").toLowerCase().includes(q) ||
        (u.domicile ?? "").toLowerCase().includes(q)
      );
    });
  }, [
    activeRoleTab,
    participantsList,
    adminsList,
    planFilter,
    statusFilter,
    searchQuery,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredList.length / ITEMS_PER_PAGE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const startRowIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const paginatedList = useMemo(
    () => filteredList.slice(startRowIndex, startRowIndex + ITEMS_PER_PAGE),
    [filteredList, startRowIndex],
  );

  async function runServerAction(
    fn: () => Promise<{ ok: boolean; message?: string; error?: string }>,
  ) {
    setFeedback(null);
    setIsBusy(true);
    try {
      const res = await fn();
      if (res.ok) {
        setFeedback({
          type: "success",
          text: res.message || "Perubahan berhasil disimpan.",
        });
        router.refresh();
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Terjadi kesalahan saat memproses permintaan.",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        text: "Terjadi kesalahan jaringan saat memproses aksi.",
      });
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Overlay Blur Loader Serasi dengan Global loading.tsx */}
      {isBusy && (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="fixed inset-0 z-[80] flex min-h-screen flex-col items-center justify-center bg-white/70 px-4 backdrop-blur-md transition-all"
        >
          <div
            aria-hidden="true"
            className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-[#072c4d]"
          />
          <p className="mt-4 text-sm font-semibold text-[#072c4d]">
            Memuat halaman...
          </p>
        </div>
      )}

      {/* Navigasi Breadcrumb + Tombol Export CSV */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-600"
        >
          <Link
            href="/dashboard"
            title="Kembali ke Dashboard"
            aria-label="Kembali ke Dashboard"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:border-[#072c4d] hover:bg-sky-50 hover:text-[#072c4d]"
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

          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 shadow-2xs">
            <Link
              href="/dashboard"
              className="text-slate-500 transition hover:text-[#072c4d]"
            >
              Dashboard
            </Link>
            <span aria-hidden="true" className="text-slate-300">
              /
            </span>
            <span className="font-extrabold text-[#072c4d]">Data Pengguna</span>
          </div>
        </nav>

        <button
          type="button"
          onClick={() => downloadUsersCsv(filteredList, activeRoleTab)}
          className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-[#072c4d] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[#04182b]"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            aria-hidden="true"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Export CSV ({activeRoleTab === "PARTICIPANT" ? "Peserta" : "Admin"})
        </button>
      </div>

      {/* 4 Kartu Ringkasan Real-Time */}
      <UsersSummaryCards summary={summary} />

      {/* Notifikasi Feedback Aksi Admin */}
      {feedback && (
        <div
          role="alert"
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-bold shadow-2xs ${
            feedback.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="cursor-pointer rounded-lg px-2 py-1 text-xs font-extrabold hover:bg-black/5"
          >
            ✕
          </button>
        </div>
      )}

      {/* Tab Peserta vs Admin + Tabel Paginasi 5 Baris */}
      <UsersDirectoryTableSection
        currentAdminId={currentAdminId}
        activeRoleTab={activeRoleTab}
        onChangeRoleTab={(role) => {
          setActiveRoleTab(role);
          setPlanFilter("ALL");
          setCurrentPage(1);
        }}
        participantsCount={participantsList.length}
        adminsCount={adminsList.length}
        searchQuery={searchQuery}
        onChangeSearch={(q) => {
          setSearchQuery(q);
          setCurrentPage(1);
        }}
        planFilter={planFilter}
        onChangePlanFilter={(val) => {
          setPlanFilter(val);
          setCurrentPage(1);
        }}
        statusFilter={statusFilter}
        onChangeStatusFilter={(val) => {
          setStatusFilter(val);
          setCurrentPage(1);
        }}
        totalFilteredCount={filteredList.length}
        paginatedList={paginatedList}
        itemsPerPage={ITEMS_PER_PAGE}
        safePage={safePage}
        totalPages={totalPages}
        startRowIndex={startRowIndex}
        onChangePage={setCurrentPage}
        onOpenDetail={(userId) => setSelectedUserId(userId)}
        onOpenGrantPro={(u) => setGrantModalUser(u)}
        onUnlockLogin={(userId) =>
          runServerAction(() => unlockUserLoginAction({ targetUserId: userId }))
        }
      />

      {/* Modal Pemberian Akses Pro Manual */}
      {grantModalUser && (
        <GrantProModal
          targetUser={grantModalUser}
          availablePlans={availablePlans}
          onClose={() => setGrantModalUser(null)}
          onConfirmPlan={async ({
            planId,
            generateInvoice,
            adminNote,
            idempotencyKey,
            confirmExtension,
          }) => {
            const targetId = grantModalUser.id;
            setGrantModalUser(null);
            await runServerAction(() =>
              grantPlanDirectlyByAdminAction({
                targetUserId: targetId,
                planId,
                generateInvoice,
                adminNote,
                idempotencyKey,
                confirmExtension,
              }),
            );
          }}
          onConfirmCustomDays={async ({
            days,
            idempotencyKey,
            confirmExtension,
          }) => {
            const targetId = grantModalUser.id;
            setGrantModalUser(null);
            await runServerAction(() =>
              grantManualPremiumAction({
                targetUserId: targetId,
                durationDays: days,
                idempotencyKey,
                confirmExtension,
              }),
            );
          }}
        />
      )}

      {/* Modal Detail Lengkap Pengguna & Aksi Admin */}
      {selectedUser && (
        <UserDetailModal
          selectedUser={selectedUser}
          currentAdminId={currentAdminId}
          onClose={() => setSelectedUserId(null)}
          onOpenGrantPro={(u) => {
            setGrantModalUser(u);
            setGrantDays(30);
          }}
          onRevokePro={(userId) =>
            runServerAction(() => revokePremiumAction({ targetUserId: userId }))
          }
          onUnlockLogin={(userId) =>
            runServerAction(() =>
              unlockUserLoginAction({ targetUserId: userId }),
            )
          }
          onForceLogoutDevices={(userId) =>
            runServerAction(() =>
              forceLogoutUserDevicesAction({ targetUserId: userId }),
            )
          }
          onChangeRole={(userId, newRole) =>
            runServerAction(() =>
              changeUserRoleAction({ targetUserId: userId, newRole }),
            )
          }
          onToggleBan={(userId) =>
            runServerAction(() => toggleBanUserAction({ targetUserId: userId }))
          }
        />
      )}
    </div>
  );
}
