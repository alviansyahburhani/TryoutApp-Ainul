"use client";

import { isLifetimeDate } from "@/components/billing/billing-types";
import {
  formatDateOnlyId,
  formatDateTimeId,
  formatRelativeAgo,
  getActivityBadgeMeta,
  getInitials,
  type AdminManagedUserItem,
} from "@/components/users/user-admin-helpers";

export function UsersDirectoryTableSection({
  currentAdminId,
  activeRoleTab,
  onChangeRoleTab,
  participantsCount,
  adminsCount,
  searchQuery,
  onChangeSearch,
  planFilter,
  onChangePlanFilter,
  statusFilter,
  onChangeStatusFilter,
  totalFilteredCount,
  paginatedList,
  itemsPerPage,
  safePage,
  totalPages,
  startRowIndex,
  onChangePage,
  onOpenDetail,
  onOpenGrantPro,
  onUnlockLogin,
}: {
  currentAdminId: string;
  activeRoleTab: "PARTICIPANT" | "ADMIN";
  onChangeRoleTab: (role: "PARTICIPANT" | "ADMIN") => void;
  participantsCount: number;
  adminsCount: number;
  searchQuery: string;
  onChangeSearch: (q: string) => void;
  planFilter: "ALL" | "PRO" | "FREE";
  onChangePlanFilter: (v: "ALL" | "PRO" | "FREE") => void;
  statusFilter: "ALL" | "ACTIVE" | "LOCKED_OR_BANNED";
  onChangeStatusFilter: (v: "ALL" | "ACTIVE" | "LOCKED_OR_BANNED") => void;
  totalFilteredCount: number;
  paginatedList: AdminManagedUserItem[];
  itemsPerPage: number;
  safePage: number;
  totalPages: number;
  startRowIndex: number;
  onChangePage: (page: number) => void;
  onOpenDetail: (userId: string) => void;
  onOpenGrantPro: (user: AdminManagedUserItem) => void;
  onUnlockLogin: (userId: string) => void;
}) {
  const roleWord = activeRoleTab === "PARTICIPANT" ? "peserta" : "admin";

  return (
    <section className="min-w-0 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-center lg:justify-between">
        {/* Segmented Switch Peserta vs Admin */}
        <div
          role="tablist"
          aria-label="Kategori peran pengguna"
          className="inline-flex flex-wrap rounded-2xl bg-slate-100 p-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeRoleTab === "PARTICIPANT"}
            onClick={() => onChangeRoleTab("PARTICIPANT")}
            className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition sm:text-sm ${
              activeRoleTab === "PARTICIPANT"
                ? "bg-[#072c4d] text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>Data Peserta</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                activeRoleTab === "PARTICIPANT"
                  ? "bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] text-[#04182b]"
                  : "bg-slate-200 text-slate-700"
              }`}
            >
              {participantsCount}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeRoleTab === "ADMIN"}
            onClick={() => onChangeRoleTab("ADMIN")}
            className={`flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition sm:text-sm ${
              activeRoleTab === "ADMIN"
                ? "bg-[#072c4d] text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span>Data Administrator</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                activeRoleTab === "ADMIN"
                  ? "bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] text-[#04182b]"
                  : "bg-slate-200 text-slate-700"
              }`}
            >
              {adminsCount}
            </span>
          </button>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[230px] flex-1 sm:w-72">
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder="Cari nama, email, WA, instansi..."
              aria-label="Cari pengguna"
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pr-3.5 pl-9 text-xs font-medium text-slate-900 transition focus:border-[#072c4d] focus:bg-white focus:outline-none"
            />
          </div>

          {activeRoleTab === "PARTICIPANT" && (
            <select
              aria-label="Filter status paket peserta"
              value={planFilter}
              onChange={(e) =>
                onChangePlanFilter(e.target.value as "ALL" | "PRO" | "FREE")
              }
              className="h-10 cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 focus:border-[#072c4d] focus:bg-white focus:outline-none"
            >
              <option value="ALL">Semua Paket</option>
              <option value="PRO">Khusus Pro / Premium</option>
              <option value="FREE">Khusus Gratis (Free)</option>
            </select>
          )}

          <select
            aria-label="Filter status keamanan akun"
            value={statusFilter}
            onChange={(e) =>
              onChangeStatusFilter(
                e.target.value as "ALL" | "ACTIVE" | "LOCKED_OR_BANNED",
              )
            }
            className="h-10 cursor-pointer rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 focus:border-[#072c4d] focus:bg-white focus:outline-none"
          >
            <option value="ALL">Semua Status Akun</option>
            <option value="ACTIVE">Akun Aktif Normal</option>
            <option value="LOCKED_OR_BANNED">Terkunci / Dibekukan</option>
          </select>
        </div>
      </div>

      {/* Info Urutan Otomatis Real-Time */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-sky-50/80 px-3.5 py-2.5 text-xs text-[#072c4d]">
        <div className="flex items-center gap-2 font-semibold">
          <span className="inline-block h-2 w-2 rounded-full bg-[#D7AE46]" />
          <span>
            Diurutkan otomatis berdasarkan <strong>Aktivitas Terbaru</strong>{" "}
            (Pengguna Baru, Login Baru, Update Data Diri, &amp; Upgrade Pro
            muncul paling atas).
          </span>
        </div>
        <span className="font-bold text-slate-600">
          {totalFilteredCount === 0
            ? `0 ${roleWord}`
            : `Menampilkan ${startRowIndex + 1}–${Math.min(startRowIndex + itemsPerPage, totalFilteredCount)} dari ${totalFilteredCount} ${roleWord}`}
        </span>
      </div>

      {/* Tabel Daftar Pengguna */}
      {totalFilteredCount === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-200 py-14 text-center">
          <p className="text-sm font-bold text-slate-700">
            Tidak ada data{" "}
            {activeRoleTab === "PARTICIPANT" ? "peserta" : "administrator"} yang
            sesuai dengan pencarian/filter.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Coba ubah kata kunci pencarian atau reset filter di atas.
          </p>
        </div>
      ) : (
        <>
          {/* 1. TAMPILAN KARTU RESPONSIF (Mobile, Tablet, & Layar Menengah < 1280px) */}
          <div className="mt-5 space-y-3.5 xl:hidden">
            {paginatedList.map((u) => {
              const actBadge = getActivityBadgeMeta(u.latestActivityReason);
              const isSelf = u.id === currentAdminId;

              return (
                <article
                  key={u.id}
                  className={`rounded-2xl border p-4 transition ${
                    u.isRecent24h
                      ? "border-amber-200 bg-amber-50/25"
                      : "border-slate-200/90 bg-slate-50/40"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-slate-200/80 pb-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {u.image ? (
                        <img
                          src={u.image}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#072c4d] text-xs font-extrabold text-white">
                          {getInitials(u.name, u.email)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate font-extrabold text-slate-900">
                            {u.name || "Belum Mengisi Nama"}
                          </p>
                          {isSelf && (
                            <span className="rounded-full bg-[#072c4d] px-2 py-0.5 text-[10px] font-bold text-white">
                              Anda
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs text-slate-500">
                          {u.email}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold whitespace-nowrap ${actBadge.className}`}
                    >
                      {actBadge.label}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                        Kontak &amp; Instansi
                      </p>
                      {u.whatsapp ? (
                        <a
                          href={`https://wa.me/${u.whatsapp}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-0.5 inline-block font-extrabold text-emerald-700 underline"
                        >
                          +{u.whatsapp}
                        </a>
                      ) : (
                        <p className="mt-0.5 text-slate-400">WA belum diisi</p>
                      )}
                      <p className="truncate font-semibold text-slate-700">
                        {u.institution || "-"}
                      </p>
                    </div>

                    {activeRoleTab === "PARTICIPANT" && (
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                          Paket &amp; Tryout
                        </p>
                        <p className="mt-0.5 font-extrabold text-slate-900">
                          {u.isPremium
                            ? `PRO (${u.activePlanName || "Aktif"})`
                            : "GRATIS (FREE)"}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {u.totalFinishedAttempts > 0
                            ? `${u.totalFinishedAttempts}x Selesai • Tertinggi: ${u.highestScore ?? 0}`
                            : "Belum mengerjakan tryout"}
                        </p>
                      </div>
                    )}

                    <div className="min-w-0">
                      <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                        Status &amp; Aktivitas
                      </p>
                      <p className="mt-0.5 font-bold text-slate-800">
                        {u.isBanned
                          ? "Dibekukan (Banned)"
                          : u.isCurrentlyLocked
                            ? "Terkunci Sementara"
                            : "Aktif Normal"}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {formatRelativeAgo(u.latestActivityIso)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200/80 pt-3">
                    <button
                      type="button"
                      onClick={() => onOpenDetail(u.id)}
                      className="h-8 cursor-pointer rounded-lg border border-[#072c4d] bg-white px-3 text-[11px] font-extrabold text-[#072c4d] transition hover:bg-sky-50"
                    >
                      Lihat Detail
                    </button>

                    {u.role === "PARTICIPANT" && (
                      <button
                        type="button"
                        onClick={() => onOpenGrantPro(u)}
                        className="h-8 cursor-pointer rounded-lg bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-3 text-[11px] font-extrabold text-[#04182b] transition hover:brightness-105"
                      >
                        {u.isPremium ? "+ Perpanjang Pro" : "Beri Pro"}
                      </button>
                    )}

                    {u.isCurrentlyLocked && (
                      <button
                        type="button"
                        onClick={() => onUnlockLogin(u.id)}
                        className="h-8 cursor-pointer rounded-lg bg-amber-500 px-2.5 text-[11px] font-extrabold text-white hover:bg-amber-600"
                      >
                        Buka Kunci
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* 2. TAMPILAN TABEL DESKTOP FLUID (>= 1280px) */}
          <div className="mt-5 hidden min-w-0 overflow-x-auto xl:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-extrabold tracking-wider text-slate-600 uppercase">
                  <th className="rounded-tl-xl px-3.5 py-3.5">
                    Profil &amp; Metode Masuk
                  </th>
                  <th className="px-3.5 py-3.5">Aktivitas Terbaru</th>
                  <th className="px-3.5 py-3.5">Kontak &amp; Instansi</th>
                  {activeRoleTab === "PARTICIPANT" && (
                    <>
                      <th className="px-3.5 py-3.5">Status Paket</th>
                      <th className="px-3.5 py-3.5">Progres Tryout</th>
                    </>
                  )}
                  <th className="px-3.5 py-3.5">Status Keamanan</th>
                  <th className="rounded-tr-xl px-3.5 py-3.5 text-right">
                    Aksi Kelola
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginatedList.map((u) => {
                  const actBadge = getActivityBadgeMeta(u.latestActivityReason);
                  const isSelf = u.id === currentAdminId;

                  return (
                    <tr
                      key={u.id}
                      className={`transition hover:bg-sky-50/40 ${
                        u.isRecent24h ? "bg-amber-50/20" : "bg-white"
                      }`}
                    >
                      {/* 1. Profil & Metode Masuk */}
                      <td className="px-3.5 py-4 align-top">
                        <div className="flex items-start gap-3">
                          {u.image ? (
                            <img
                              src={u.image}
                              alt=""
                              className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#072c4d] text-xs font-extrabold text-white">
                              {getInitials(u.name, u.email)}
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-extrabold text-slate-900">
                                {u.name || "Belum Mengisi Nama"}
                              </p>
                              {isSelf && (
                                <span className="rounded-full bg-[#072c4d] px-2 py-0.5 text-[10px] font-bold text-white">
                                  Anda
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 max-w-[190px] truncate text-slate-500">
                              {u.email}
                            </p>

                            <div className="mt-1.5 flex flex-wrap items-center gap-1">
                              {u.oauthProviders.includes("google") && (
                                <span className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                                  Google
                                </span>
                              )}
                              {u.hasPassword && (
                                <span className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                                  Email &amp; Sandi
                                </span>
                              )}
                              {u.role === "PARTICIPANT" && (
                                <span
                                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                    u.profileCompletedAtIso
                                      ? "bg-emerald-50 text-emerald-800"
                                      : "bg-amber-50 text-amber-800"
                                  }`}
                                >
                                  {u.profileCompletedAtIso
                                    ? "Biodata Lengkap"
                                    : "Belum Onboarding"}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 2. Aktivitas Terbaru */}
                      <td className="px-3.5 py-4 align-top">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold whitespace-nowrap ${actBadge.className}`}
                          >
                            {u.isRecent24h && (
                              <span
                                aria-hidden="true"
                                className="h-1.5 w-1.5 rounded-full bg-current"
                              />
                            )}
                            {actBadge.label}
                          </span>
                          <p className="font-bold text-slate-800">
                            {formatRelativeAgo(u.latestActivityIso)}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {formatDateTimeId(u.latestActivityIso)}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Daftar: {formatDateOnlyId(u.createdAtIso)}
                          </p>
                        </div>
                      </td>

                      {/* 3. Kontak, Gender, Instansi, Domisili */}
                      <td className="px-3.5 py-4 align-top">
                        <div className="space-y-1">
                          {u.whatsapp ? (
                            <a
                              href={`https://wa.me/${u.whatsapp}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-extrabold whitespace-nowrap text-emerald-700 underline decoration-emerald-300 underline-offset-2 hover:text-emerald-900"
                            >
                              <span>+{u.whatsapp}</span>
                            </a>
                          ) : (
                            <span className="text-slate-400">WA belum diisi</span>
                          )}

                          <p className="font-semibold text-slate-700">
                            {u.gender === "MALE"
                              ? "Laki-Laki"
                              : u.gender === "FEMALE"
                                ? "Perempuan"
                                : "Gender: -"}{" "}
                            {u.institution ? `• ${u.institution}` : ""}
                          </p>

                          {u.domicile && (
                            <p className="line-clamp-1 max-w-[200px] text-[11px] text-slate-500">
                              {u.domicile}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* 4 & 5. Khusus Tab Peserta */}
                      {activeRoleTab === "PARTICIPANT" && (
                        <>
                          <td className="px-3.5 py-4 align-top">
                            {u.isPremium ? (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1 rounded-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-2.5 py-0.5 text-[10px] font-extrabold whitespace-nowrap text-[#04182b] shadow-2xs">
                                  PRO / PREMIUM
                                </span>
                                <p className="font-bold text-slate-800">
                                  {u.activePlanName || "Paket Pro"}
                                </p>
                                <p className="text-[11px] font-semibold text-emerald-700">
                                  {isLifetimeDate(u.activeSubEndsAtIso)
                                    ? "Lifetime Access"
                                    : `Sisa ${u.activeSubDaysLeft ?? 0} hari (s/d ${formatDateOnlyId(u.activeSubEndsAtIso)})`}
                                </p>
                              </div>
                            ) : (
                              <div className="space-y-1">
                                <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-extrabold whitespace-nowrap text-slate-600">
                                  GRATIS (FREE)
                                </span>
                                <p className="text-[11px] text-slate-400">
                                  Akses bab &amp; soal terbatas
                                </p>
                              </div>
                            )}
                          </td>

                          <td className="px-3.5 py-4 align-top">
                            {u.totalFinishedAttempts > 0 ? (
                              <div className="space-y-1">
                                <p className="font-extrabold text-slate-900">
                                  {u.totalFinishedAttempts}x Selesai
                                </p>
                                <p className="text-[11px] font-semibold text-[#072c4d]">
                                  Tertinggi:{" "}
                                  <strong>{u.highestScore ?? 0}</strong> • Rata:{" "}
                                  <strong>{u.averageScore ?? 0}</strong>
                                </p>
                                {u.latestPassed !== null && (
                                  <span
                                    className={`inline-block rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                      u.latestPassed
                                        ? "bg-emerald-50 text-emerald-800"
                                        : "bg-amber-50 text-amber-800"
                                    }`}
                                  >
                                    {u.latestPassed
                                      ? "Terakhir: Lulus PG"
                                      : "Terakhir: Belum PG"}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400">
                                Belum mengerjakan tryout
                              </span>
                            )}
                          </td>
                        </>
                      )}

                      {/* 6. Status Keamanan */}
                      <td className="px-3.5 py-4 align-top">
                        <div className="space-y-1">
                          {u.isBanned ? (
                            <span className="inline-block rounded-full bg-red-100 px-2.5 py-0.5 text-[10px] font-extrabold whitespace-nowrap text-red-800">
                              Dibekukan (Banned)
                            </span>
                          ) : u.isCurrentlyLocked ? (
                            <span className="inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold whitespace-nowrap text-amber-900">
                              Terkunci Sementara
                            </span>
                          ) : (
                            <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold whitespace-nowrap text-emerald-900">
                              Aktif
                            </span>
                          )}

                          <p className="text-[11px] text-slate-500">
                            Login:{" "}
                            <strong className="text-slate-700">
                              {u.lastLoginAtIso
                                ? formatRelativeAgo(u.lastLoginAtIso)
                                : "Belum tercatat"}
                            </strong>
                          </p>
                        </div>
                      </td>

                      {/* 7. Aksi Kelola */}
                      <td className="px-3.5 py-4 text-right align-top">
                        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onOpenDetail(u.id)}
                            className="h-8 cursor-pointer rounded-lg border border-[#072c4d] bg-white px-3 text-[11px] font-extrabold text-[#072c4d] transition hover:bg-sky-50"
                          >
                            Lihat Detail
                          </button>

                          {u.role === "PARTICIPANT" && (
                            <button
                              type="button"
                              onClick={() => onOpenGrantPro(u)}
                              className="h-8 cursor-pointer rounded-lg bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-2.5 text-[11px] font-extrabold text-[#04182b] transition hover:brightness-105"
                            >
                              {u.isPremium ? "+ Perpanjang Pro" : "Beri Pro"}
                            </button>
                          )}

                          {u.isCurrentlyLocked && (
                            <button
                              type="button"
                              onClick={() => onUnlockLogin(u.id)}
                              className="h-8 cursor-pointer rounded-lg bg-amber-500 px-2.5 text-[11px] font-extrabold text-white hover:bg-amber-600"
                            >
                              Buka Kunci
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Paginasi 5 Pengguna per Halaman */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="text-xs font-semibold text-slate-500">
              Halaman <strong className="text-slate-900">{safePage}</strong>{" "}
              dari <strong className="text-slate-900">{totalPages}</strong> •
              Maksimal{" "}
              <strong className="text-slate-900">{itemsPerPage} nama</strong>{" "}
              per halaman
            </p>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => onChangePage(Math.max(1, safePage - 1))}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 transition hover:border-[#072c4d] hover:text-[#072c4d] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <svg
                  className="h-3.5 w-3.5"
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
                Sebelumnya
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => onChangePage(pageNum)}
                    aria-current={pageNum === safePage ? "page" : undefined}
                    className={`h-9 min-w-[36px] cursor-pointer rounded-xl px-2.5 text-xs font-extrabold transition ${
                      pageNum === safePage
                        ? "bg-[#072c4d] text-white shadow-2xs"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-[#072c4d] hover:text-[#072c4d]"
                    }`}
                  >
                    {pageNum}
                  </button>
                ),
              )}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => onChangePage(Math.min(totalPages, safePage + 1))}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 transition hover:border-[#072c4d] hover:text-[#072c4d] disabled:cursor-not-allowed disabled:opacity-45"
              >
                Berikutnya
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
