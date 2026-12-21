"use client";

import { useState } from "react";
import Link from "next/link";
import type { DashboardUserSummary } from "@/components/dashboard-shell";
import { MemberIdCardModal } from "@/components/dashboard/member-id-card-modal";
import {
  formatBillingDateOnly,
  isLifetimeDate,
  isLifetimeDuration,
  type AdminPlanItem,
  type ParticipantActiveSubData,
} from "@/components/billing/billing-types";

export function UserSubPaketAktif({
  isPremium,
  activeSubscription,
  userSummary,
  activeFreePlans = [],
}: {
  isPremium: boolean;
  activeSubscription: ParticipantActiveSubData | null;
  userSummary: DashboardUserSummary;
  activeFreePlans?: AdminPlanItem[];
}) {
  const [idCardOpen, setIdCardOpen] = useState(false);

  const isLifetime = activeSubscription
    ? isLifetimeDuration(activeSubscription.durationDays) ||
    isLifetimeDate(activeSubscription.endsAtIso)
    : false;
  const startMs = activeSubscription
    ? new Date(activeSubscription.startsAtIso).getTime()
    : 0;
  const endMs = activeSubscription
    ? new Date(activeSubscription.endsAtIso).getTime()
    : 0;
  const totalSpanDays = activeSubscription
    ? Math.max(
      1,
      activeSubscription.durationDays ||
      Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)),
    )
    : 30;
  const remainingPercent = activeSubscription
    ? isLifetime
      ? 100
      : Math.min(
        100,
        Math.max(
          6,
          Math.round((activeSubscription.daysLeft / totalSpanDays) * 100),
        ),
      )
    : 0;

  return (
    <div className="space-y-5">
      {isPremium && activeSubscription ? (
        <section className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-xs">
          {/* Header Biru Ocean Paket Aktif */}
          <div className="relative overflow-hidden bg-[linear-gradient(135deg,#0c4f82_0%,#072c4d_58%,#04182b_100%)] p-6 text-white sm:p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -bottom-12 h-48 w-48 rounded-full bg-sky-400/12"
            />

            <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-1 text-[11px] font-extrabold tracking-wider text-emerald-300 uppercase ring-1 ring-emerald-300/30">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-emerald-300"
                  />
                  Member Pro Aktif
                </span>
                <h1 className="mt-2.5 text-2xl font-extrabold text-white sm:text-3xl">
                  {activeSubscription.planName}
                </h1>
                <p className="mt-1 text-xs text-sky-100/85 sm:text-sm">
                  Seluruh fasilitas belajar &amp; simulasi CAT Anda saat ini terbuka tanpa batas.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIdCardOpen(true)}
                  className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-white px-4 text-xs font-extrabold text-[#072c4d] shadow-sm transition hover:bg-sky-50"
                >
                  <span>Download ID Card (PDF)</span>
                </button>
                {!isLifetime && (
                  <Link
                    href="/dashboard/billing"
                    className="inline-flex h-10 items-center rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-4 text-xs font-extrabold text-[#04182b] shadow-sm transition hover:brightness-105"
                  >
                    + Perpanjang Masa Aktif
                  </Link>
                )}
              </div>
            </div>

            {/* Bar Masa Berlaku */}
            <div className="relative z-10 mt-6 rounded-2xl border border-white/15 bg-white/8 p-4 backdrop-blur-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-sky-100">
                  Sisa Masa Berlaku Langganan
                </span>
                <span className="rounded-lg bg-emerald-400/20 px-2.5 py-1 font-extrabold text-emerald-300">
                  {isLifetime
                    ? "Lifetime Access"
                    : `${activeSubscription.daysLeft} Hari Tersisa`}
                </span>
              </div>

              <div
                role="progressbar"
                aria-label="Sisa masa berlaku paket Pro"
                aria-valuenow={remainingPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/15"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-300 transition-all"
                  style={{ width: `${remainingPercent}%` }}
                />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-4 border-t border-white/12 pt-3 text-xs">
                <div>
                  <p className="text-sky-200/75">Tanggal Mulai Aktif</p>
                  <p className="mt-0.5 text-sm font-extrabold text-white">
                    {formatBillingDateOnly(activeSubscription.startsAtIso)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sky-200/75">Berlaku Sampai Dengan</p>
                  <p className="mt-0.5 text-sm font-extrabold text-amber-300">
                    {formatBillingDateOnly(activeSubscription.endsAtIso)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Rincian Hak Akses Pro yang Sedang Terbuka */}
          <div className="p-6 sm:p-7">
            <h2 className="text-sm font-extrabold text-slate-900">
              Fasilitas Paket Pro Anda yang Sedang Aktif
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Link
                href="/dashboard/modules"
                className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 transition hover:border-[#072c4d] hover:bg-sky-50/50"
              >
                <span className="inline-block rounded-lg bg-[#072c4d] px-2.5 py-1 text-[10px] font-extrabold text-white uppercase">
                  Terbuka Penuh
                </span>
                <p className="mt-2.5 text-sm font-extrabold text-slate-900">
                  Seluruh Bab Modul
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Baca seluruh bab modul pembelajaran tanpa batas gembok bab gratis.
                </p>
              </Link>

              <Link
                href="/dashboard/tryouts"
                className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 transition hover:border-[#072c4d] hover:bg-sky-50/50"
              >
                <span className="inline-block rounded-lg bg-[#072c4d] px-2.5 py-1 text-[10px] font-extrabold text-white uppercase">
                  Terbuka Penuh
                </span>
                <p className="mt-2.5 text-sm font-extrabold text-slate-900">
                  Seluruh Soal &amp; Pembahasan CAT
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Kerjakan seluruh nomor soal simulasi tryout lengkap dengan skor &amp; pembahasan.
                </p>
              </Link>

              <Link
                href="/dashboard/chat"
                className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 transition hover:border-[#072c4d] hover:bg-sky-50/50"
              >
                <span className="inline-block rounded-lg bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-2.5 py-1 text-[10px] font-extrabold text-[#04182b] uppercase">
                  Eksklusif Pro
                </span>
                <p className="mt-2.5 text-sm font-extrabold text-slate-900">
                  Konsultasi Mentor &amp; ID Card
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Diskusi materi bersama mentor alumni serta unduh kartu tanda peserta Pro.
                </p>
              </Link>
            </div>
          </div>
        </section>
      ) : (
        /* Tampilan Jika Peserta Belum Memiliki Paket Pro Aktif */
        <div className="space-y-5">
          {activeFreePlans.length > 0 && (
            <section className="overflow-hidden rounded-3xl border border-slate-300/45 bg-[linear-gradient(155deg,#1E293B_0%,#334155_54%,#475569_100%)] p-6 text-white shadow-sm sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[linear-gradient(135deg,#F8FAFC_0%,#E2E8F0_55%,#CBD5E1_100%)] px-3 py-1 text-[11px] font-extrabold tracking-wider text-[#0F172A] uppercase shadow-2xs">
                    Akses Tryout Gratis Aktif
                  </span>
                  <h2 className="mt-2.5 text-lg font-extrabold text-white sm:text-xl">
                    {activeFreePlans.map((p) => p.name).join(" • ")}
                  </h2>
                  <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-200/90">
                    Klaim persyaratan gratis Anda telah disetujui Admin. Seluruh
                    soal &amp; pembahasan CAT untuk paket tryout terpilih di
                    bawah ini telah terbuka penuh (Modul Materi PDF &amp; Tryout
                    VIP tetap khusus Member Pro).
                  </p>
                </div>

                <Link
                  href="/dashboard/tryouts"
                  className="inline-flex h-10 shrink-0 items-center rounded-xl bg-[linear-gradient(135deg,#F8FAFC_0%,#E2E8F0_55%,#CBD5E1_100%)] px-4 text-xs font-extrabold text-[#0F172A] shadow-2xs transition hover:brightness-105"
                >
                  Buka Simulasi Tryout
                </Link>
              </div>

              {activeFreePlans.some((p) => p.tryoutTitles.length > 0) && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-white/15 pt-3.5">
                  {Array.from(
                    new Set(activeFreePlans.flatMap((p) => p.tryoutTitles)),
                  ).map((title) => (
                    <span
                      key={title}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-slate-100"
                    >
                      <span className="text-slate-200">✓</span>
                      <span>{title}</span>
                    </span>
                  ))}
                </div>
              )}
            </section>
          )}

          <section className="rounded-3xl border border-slate-200/90 bg-white p-6 text-center shadow-xs sm:p-10">
            <span className="inline-block rounded-full bg-slate-100 px-3.5 py-1 text-[11px] font-extrabold text-slate-700 uppercase">
              {activeFreePlans.length > 0
                ? "Status Akun: Akses Tryout Gratis Terpilih"
                : "Status Saat Ini: Akun Gratis (Free)"}
            </span>
            <h1 className="mt-3 text-xl font-extrabold text-slate-900 sm:text-2xl">
              Anda Belum Memiliki Paket Pro Penuh
            </h1>
            <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-slate-600 sm:text-sm">
              {activeFreePlans.length > 0
                ? "Untuk membuka seluruh bab Modul Materi PDF eksklusif, seluruh Tryout VIP lainnya, dan kartu ID Card Member Pro, silakan upgrade kapan saja ke Paket Pro."
                : "Saat ini akses akun Anda masih terbatas pada bab awal modul pembelajaran dan batas nomor soal gratis pada simulasi tryout. Aktifkan paket Pro untuk membuka seluruh materi & soal secara penuh."}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/dashboard/billing"
                className="inline-flex h-11 items-center rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-6 text-xs font-extrabold text-[#04182b] shadow-sm transition hover:brightness-105"
              >
                Upgrade ke Paket Pro Penuh
              </Link>
              <Link
                href="/dashboard/billing/invoice"
                className="inline-flex h-11 items-center rounded-xl border border-slate-300 bg-white px-5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
              >
                Buka Pesanan &amp; Klaim Saya
              </Link>
            </div>
          </section>
        </div>
      )}

      {idCardOpen && isPremium && (
        <MemberIdCardModal
          user={userSummary}
          onClose={() => setIdCardOpen(false)}
        />
      )}
    </div>
  );
}
