"use client";

import { useState } from "react";
import Link from "next/link";
import {
  isLifetimeDate,
  isLifetimeDuration,
} from "@/components/billing/billing-types";
import type { DashboardUserSummary } from "@/components/dashboard-shell";
import { MemberIdCardModal } from "@/components/dashboard/member-id-card-modal";

function formatIdDate(iso: string | null) {
  if (!iso) return "-";
  if (isLifetimeDate(iso)) return "Lifetime Access";
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function AccountStatusPopover({ user }: { user: DashboardUserSummary }) {
  const [accountOpen, setAccountOpen] = useState(false);
  const [idCardOpen, setIdCardOpen] = useState(false);

  const initial = (user.name || user.email || "U")
    .trim()
    .charAt(0)
    .toUpperCase();

  const isLifetime =
    user.isPremium &&
    (isLifetimeDuration(user.planDurationDays) ||
      isLifetimeDate(user.subscriptionEndsAt));
  const totalPlanDays = Math.max(1, user.planDurationDays || 30);
  const remainingPercent = isLifetime
    ? 100
    : user.subscriptionDaysLeft !== null
      ? Math.min(
          100,
          Math.max(
            6,
            Math.round((user.subscriptionDaysLeft / totalPlanDays) * 100),
          ),
        )
      : user.role === "ADMIN"
        ? 100
        : 0;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setAccountOpen((v) => !v)}
        aria-expanded={accountOpen}
        aria-haspopup="dialog"
        aria-label="Lihat status langganan dan jangka waktu akun"
        className="flex cursor-pointer items-center gap-2.5 rounded-full py-1 pr-1.5 pl-2.5 transition hover:bg-slate-200/60"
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
      </button>

      {accountOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setAccountOpen(false)}
            className="fixed inset-0 z-40"
          />

          <div
            role="dialog"
            aria-label="Informasi status akun dan masa aktif"
            className="absolute right-0 z-50 mt-2.5 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="bg-[linear-gradient(135deg,#0c4f82_0%,#072c4d_58%,#04182b_100%)] p-4 text-white">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-sky-100/80">
                    {user.email}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold tracking-wider uppercase ${
                    user.role === "ADMIN"
                      ? "bg-amber-400 text-slate-950"
                      : user.isPremium
                        ? "bg-emerald-400 text-slate-950"
                        : "bg-white/15 text-white"
                  }`}
                >
                  {user.role === "ADMIN"
                    ? "ADMIN"
                    : user.isPremium
                      ? "PREMIUM"
                      : "FREE"}
                </span>
              </div>
            </div>

            <div className="space-y-4 p-4 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-600">
                    Status Akun
                  </span>
                  <span className="font-bold text-[#072c4d]">
                    {user.role === "ADMIN"
                      ? "Administrator Penuh"
                      : user.isPremium
                        ? (user.planName ?? "Paket Premium Aktif")
                        : "Akun Gratis (Free)"}
                  </span>
                </div>

                {user.role === "ADMIN" ? (
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
                    Akun administrator memiliki akses tanpa batas waktu ke seluruh modul, tryout, dan panel pengelolaan.
                  </p>
                ) : user.isPremium ? (
                  <div className="mt-3 space-y-2 border-t border-slate-200/80 pt-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Mulai Aktif</span>
                      <span className="font-semibold text-slate-800">
                        {formatIdDate(user.subscriptionStartsAt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Berakhir Pada</span>
                      <span className="font-semibold text-slate-800">
                        {formatIdDate(user.subscriptionEndsAt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Sisa Waktu</span>
                      <span className="font-bold text-emerald-700">
                        {isLifetime
                          ? "Lifetime Access"
                          : `${user.subscriptionDaysLeft ?? 0} Hari Tersisa`}
                      </span>
                    </div>

                    <div
                      role="progressbar"
                      aria-label="Sisa jangka waktu langganan premium"
                      aria-valuenow={remainingPercent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200"
                    >
                      <div
                        className="h-full rounded-full bg-[#0c4f82] transition-all"
                        style={{ width: `${remainingPercent}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="mt-2.5 space-y-1.5 border-t border-slate-200/80 pt-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Jangka Waktu</span>
                      <span className="font-semibold text-slate-700">
                        Belum Berlangganan
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-600">
                      Akses saat ini terbatas pada bab modul &amp; kuota tryout gratis. Upgrade ke Premium untuk membuka seluruh fitur.
                    </p>
                  </div>
                )}
              </div>

              {user.role !== "ADMIN" && (
                <div className="flex flex-col gap-2">
                  <Link
                    href="/dashboard/billing"
                    onClick={() => setAccountOpen(false)}
                    className="flex h-10 w-full items-center justify-center rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-4 text-xs font-extrabold text-[#04182b] shadow-xs transition hover:brightness-105"
                  >
                    {user.isPremium
                      ? "Perpanjang Masa Aktif Premium"
                      : "Upgrade ke Akun Premium"}
                  </Link>

                  {user.isPremium && (
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        setIdCardOpen(true);
                      }}
                      className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#072c4d] bg-white px-4 text-xs font-extrabold text-[#072c4d] transition hover:bg-sky-50"
                    >
                      <svg
                        className="h-4 w-4 shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        aria-hidden="true"
                      >
                        <rect x="3" y="4" width="18" height="16" rx="2" />
                        <circle cx="9" cy="10" r="2" />
                        <path d="M15 8h2" />
                        <path d="M15 12h2" />
                        <path d="M7 16h10" />
                      </svg>
                      <span>Download ID Card (PDF)</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Modal Pratinjau & Unduh PDF ID Card Khusus Peserta Pro */}
      {idCardOpen && user.role !== "ADMIN" && user.isPremium && (
        <MemberIdCardModal user={user} onClose={() => setIdCardOpen(false)} />
      )}
    </div>
  );
}
