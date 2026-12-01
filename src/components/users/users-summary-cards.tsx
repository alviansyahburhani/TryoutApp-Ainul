import type { UsersSummaryData } from "@/components/users/user-admin-helpers";

export function UsersSummaryCards({ summary }: { summary: UsersSummaryData }) {
  return (
    <section
      aria-label="Ringkasan statistik pengguna"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">
            Total Peserta &amp; Admin
          </p>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#072c4d]/10 text-[#072c4d]">
            <svg
              className="h-5 w-5"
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
          </span>
        </div>
        <p className="mt-2 text-2xl font-extrabold text-slate-900">
          {summary.totalParticipants}{" "}
          <span className="text-sm font-bold text-slate-500">Peserta</span>
        </p>
        <p className="mt-1 text-xs font-medium text-slate-500">
          Terpisah dari <strong>{summary.totalAdmins}</strong> akun Administrator
        </p>
      </div>

      <div className="rounded-2xl border border-amber-200/90 bg-gradient-to-br from-white to-amber-50/50 p-5 shadow-2xs">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold tracking-wide text-amber-900 uppercase">
            Peserta Pro Aktif
          </p>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
            </svg>
          </span>
        </div>
        <p className="mt-2 text-2xl font-extrabold text-slate-900">
          {summary.activePremiumParticipants}{" "}
          <span className="text-sm font-bold text-amber-800">Akun Pro</span>
        </p>
        <p className="mt-1 text-xs font-medium text-slate-600">
          Langganan aktif &amp; membuka seluruh modul/tryout
        </p>
      </div>

      <div className="rounded-2xl border border-emerald-200/90 bg-gradient-to-br from-white to-emerald-50/40 p-5 shadow-2xs">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold tracking-wide text-emerald-900 uppercase">
            Pendaftar Baru (7 Hari)
          </p>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="8.5" cy="7" r="4" />
              <line x1="20" y1="8" x2="20" y2="14" />
              <line x1="23" y1="11" x2="17" y2="11" />
            </svg>
          </span>
        </div>
        <p className="mt-2 text-2xl font-extrabold text-slate-900">
          +{summary.newUsersLast7Days}{" "}
          <span className="text-sm font-bold text-emerald-800">Pengguna</span>
        </p>
        <p className="mt-1 text-xs font-medium text-slate-600">
          Bergabung dalam 7 hari terakhir
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">
            Terkunci / Dibekukan
          </p>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50 text-red-700">
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </span>
        </div>
        <p className="mt-2 text-2xl font-extrabold text-slate-900">
          {summary.flaggedOrBannedCount}{" "}
          <span className="text-sm font-bold text-slate-500">Akun</span>
        </p>
        <p className="mt-1 text-xs font-medium text-slate-500">
          Akun diblokir Admin atau terkunci salah sandi 5x
        </p>
      </div>
    </section>
  );
}
