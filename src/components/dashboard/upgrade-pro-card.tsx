import Link from "next/link";
import {
  isLifetimeDate,
  isLifetimeDuration,
} from "@/components/billing/billing-types";

export type ActiveSubscriptionCardInfo = {
  planName: string;
  durationDays: number;
  startsAtIso: string;
  endsAtIso: string;
  daysLeft: number;
};

function formatDateId(iso: string): string {
  if (isLifetimeDate(iso)) return "Lifetime Access";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function UpgradeProCard({
  isAdmin,
  isPremium,
  pendingOrderCount,
  activeSubscription = null,
}: {
  isAdmin: boolean;
  isPremium: boolean;
  pendingOrderCount: number;
  activeSubscription?: ActiveSubscriptionCardInfo | null;
}) {
  // ==================== 1. TAMPILAN KHUSUS ADMIN ====================
  if (isAdmin) {
    return (
      <section
        aria-label="Panel verifikasi billing admin"
        className="relative overflow-hidden rounded-2xl border border-sky-300/20 bg-[linear-gradient(145deg,#0c4f82_0%,#072c4d_58%,#04182b_100%)] p-5 text-white shadow-lg"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -bottom-10 h-36 w-36 rounded-full bg-sky-400/15"
        />

        <div className="relative z-10">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-block rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-amber-300 uppercase">
                Mode Administrator
              </span>
              <h2 className="mt-1.5 text-lg font-extrabold text-white">
                Panel Billing &amp; Paket Pro
              </h2>
              <p className="mt-0.5 text-xs text-sky-100/85">
                {pendingOrderCount > 0
                  ? `${pendingOrderCount} bukti pembayaran menunggu verifikasi`
                  : "Belum ada antrean bukti pembayaran baru"}
              </p>
            </div>
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/12 text-amber-300"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </span>
          </div>

          <div className="mt-4 rounded-xl border border-white/12 bg-white/8 p-3.5 text-xs text-sky-50">
            <div className="flex items-center justify-between">
              <span className="text-sky-100/80">Antrean Verifikasi</span>
              <span className="font-extrabold text-amber-300">
                {pendingOrderCount} Order
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-sky-100/75">
              Kelola paket langganan, rekening/QRIS pembayaran, atau berikan akses Pro manual melalui menu Data Pengguna.
            </p>
          </div>

          <Link
            href="/dashboard/billing"
            className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-4 text-xs font-extrabold text-[#04182b] shadow-md transition hover:brightness-105"
          >
            <span>Buka Verifikasi Billing</span>
          </Link>
        </div>
      </section>
    );
  }

  // ==================== 2. TAMPILAN PESERTA SUDAH PRO (100% DARI DATABASE) ====================
  if (isPremium && activeSubscription) {
    const isLifetime =
      isLifetimeDuration(activeSubscription.durationDays) ||
      isLifetimeDate(activeSubscription.endsAtIso);
    const startMs = new Date(activeSubscription.startsAtIso).getTime();
    const endMs = new Date(activeSubscription.endsAtIso).getTime();
    const totalSpanDays = Math.max(
      1,
      activeSubscription.durationDays ||
        Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)),
    );
    const progressPercent = isLifetime
      ? 100
      : Math.min(
          100,
          Math.max(
            6,
            Math.round((activeSubscription.daysLeft / totalSpanDays) * 100),
          ),
        );

    return (
      <section
        aria-label="Informasi langganan paket Pro aktif"
        className="relative overflow-hidden rounded-2xl border border-emerald-300/25 bg-[linear-gradient(145deg,#0c4f82_0%,#072c4d_58%,#04182b_100%)] p-5 text-white shadow-lg"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -bottom-10 h-36 w-36 rounded-full bg-emerald-400/12"
        />

        <div className="relative z-10">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="mt-1.5 truncate text-lg font-extrabold text-white">
                {activeSubscription.planName}
              </h2>
              <p className="mt-0.5 text-xs text-sky-100/85">
                Seluruh modul &amp; soal tryout telah terbuka penuh
              </p>
            </div>

            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300 ring-1 ring-amber-300/30"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
              </svg>
            </span>
          </div>

          {/* Detail Masa Aktif Langganan Real-Time dari Tabel Subscriptions */}
          <div className="mt-4 space-y-2.5 rounded-xl border border-white/14 bg-white/8 p-3.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-sky-100/80">Sisa Masa Aktif</span>
              <span className="rounded-md bg-emerald-400/20 px-2 py-0.5 font-extrabold text-emerald-300">
                {isLifetime
                  ? "Lifetime Access"
                  : `${activeSubscription.daysLeft} Hari Tersisa`}
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Sisa masa aktif langganan Pro"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 w-full overflow-hidden rounded-full bg-white/15"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-amber-300 transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-white/10 pt-2.5 text-[11px]">
              <div>
                <p className="text-sky-200/70">Mulai Aktif</p>
                <p className="mt-0.5 font-bold text-white">
                  {formatDateId(activeSubscription.startsAtIso)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sky-200/70">Berakhir Pada</p>
                <p className="mt-0.5 font-bold text-amber-300">
                  {formatDateId(activeSubscription.endsAtIso)}
                </p>
              </div>
            </div>
          </div>

          <div
            className={`mt-4 grid gap-2 ${
              isLifetime ? "grid-cols-1" : "grid-cols-2"
            }`}
          >
            <Link
              href="/dashboard/chat"
              className="flex h-10 items-center justify-center rounded-xl bg-white px-3 text-xs font-extrabold text-[#072c4d] shadow-xs transition hover:bg-sky-50"
            >
              Chat Mentor
            </Link>
            {!isLifetime && (
              <Link
                href="/dashboard/billing"
                className="flex h-10 items-center justify-center rounded-xl border border-white/25 bg-white/10 px-3 text-xs font-bold text-white transition hover:bg-white/20"
              >
                Perpanjang Pro
              </Link>
            )}
          </div>
        </div>
      </section>
    );
  }

  // ==================== 3. TAMPILAN PESERTA GRATIS (BELUM PRO) ====================
  return (
    <section
      aria-label="Upgrade ke paket Pro"
      className="relative overflow-hidden rounded-2xl border border-sky-300/20 bg-[linear-gradient(145deg,#0c4f82_0%,#072c4d_58%,#04182b_100%)] p-5 text-white shadow-lg"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -bottom-10 h-36 w-36 rounded-full bg-sky-400/15"
      />

      <div className="relative z-10">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-block rounded-full bg-white/14 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-sky-100 uppercase">
              Akun Gratis (Free)
            </span>
            <h2 className="mt-1.5 text-lg font-extrabold text-white">
              Upgrade ke Paket Pro
            </h2>
            <p className="mt-0.5 text-xs text-sky-100/80">
              Buka seluruh batas bab modul &amp; soal tryout
            </p>
          </div>
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/12 text-amber-300"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          </span>
        </div>

        <ul className="mt-4 space-y-2.5 border-t border-white/12 pt-3.5 text-xs font-medium text-sky-50">
          <li className="flex items-start gap-2.5">
            <svg
              className="mt-0.5 h-4 w-4 shrink-0 text-sky-300"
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
            <span>Full akses seluruh nomor soal simulasi tryout</span>
          </li>
          <li className="flex items-start gap-2.5">
            <svg
              className="mt-0.5 h-4 w-4 shrink-0 text-sky-300"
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
            <span>Buka seluruh bab modul pembelajaran PDF</span>
          </li>
          <li className="flex items-start gap-2.5">
            <svg
              className="mt-0.5 h-4 w-4 shrink-0 text-sky-300"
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
            <span>Konsultasi &amp; bimbingan bersama mentor alumni</span>
          </li>
        </ul>

        <Link
          href="/dashboard/billing"
          className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] px-4 text-xs font-extrabold text-[#04182b] shadow-md transition hover:brightness-105"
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
          <span>Upgrade ke Paket Pro</span>
        </Link>
      </div>
    </section>
  );
}
