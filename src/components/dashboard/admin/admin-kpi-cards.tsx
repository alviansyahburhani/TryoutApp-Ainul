import {
  formatCompactRupiah,
  formatExactRupiah,
  type AdminKpiMetrics,
} from "@/components/dashboard/admin/admin-dashboard-types";

export function AdminKpiCards({ kpi }: { kpi: AdminKpiMetrics }) {
  const growthPositive =
    kpi.revenueGrowthPct !== null && kpi.revenueGrowthPct >= 0;

  return (
    <section
      aria-label="Empat indikator utama bisnis"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* 1. Pendapatan Bulan Ini vs Bulan Lalu */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-extrabold tracking-wide text-slate-500 uppercase">
            Pendapatan Bulan Ini
          </p>
          {kpi.revenueGrowthPct !== null ? (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                growthPositive
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-red-50 text-red-700"
              }`}
            >
              {growthPositive ? `+${kpi.revenueGrowthPct}%` : `${kpi.revenueGrowthPct}%`}
            </span>
          ) : (
            <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-extrabold text-[#072c4d]">
              {kpi.thisMonthPaidCount} Invoice
            </span>
          )}
        </div>

        <p
          title={formatExactRupiah(kpi.thisMonthRevenue)}
          className="mt-2.5 text-2xl font-black text-[#072c4d]"
        >
          {formatCompactRupiah(kpi.thisMonthRevenue)}
        </p>

        <p className="mt-1.5 text-[11px] font-medium text-slate-500">
          Bulan lalu:{" "}
          <strong className="text-slate-700">
            {formatCompactRupiah(kpi.lastMonthRevenue)}
          </strong>{" "}
          • Total:{" "}
          <strong className="text-emerald-700">
            {formatCompactRupiah(kpi.totalAllTimeRevenue)}
          </strong>
        </p>
      </div>

      {/* 2. Member Pro Aktif */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-extrabold tracking-wide text-slate-500 uppercase">
            Member Pro Aktif
          </p>
          <span className="rounded-full bg-[#F3D77D]/25 px-2 py-0.5 text-[10px] font-black text-[#8A6418]">
            PRO AKTIF
          </span>
        </div>

        <p className="mt-2.5 text-2xl font-black text-slate-900">
          {kpi.activeProMembersCount}{" "}
          <span className="text-xs font-bold text-slate-500">Member</span>
        </p>

        <p className="mt-1.5 text-[11px] font-medium text-slate-500">
          Dari total{" "}
          <strong className="text-slate-800">
            {kpi.totalParticipantsCount}
          </strong>{" "}
          akun peserta terdaftar
        </p>
      </div>

      {/* 3. Peserta Baru (7 & 30 Hari) */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-extrabold tracking-wide text-slate-500 uppercase">
            Peserta Baru (7 Hari)
          </p>
          <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-extrabold text-[#0c4f82]">
            Pertumbuhan
          </span>
        </div>

        <p className="mt-2.5 text-2xl font-black text-slate-900">
          +{kpi.newParticipants7d}{" "}
          <span className="text-xs font-bold text-slate-500">Peserta</span>
        </p>

        <p className="mt-1.5 text-[11px] font-medium text-slate-500">
          30 hari terakhir:{" "}
          <strong className="text-slate-800">
            +{kpi.newParticipants30d} pendaftar baru
          </strong>
        </p>
      </div>

      {/* 4. Konversi Free ke Pro (%) */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-extrabold tracking-wide text-slate-500 uppercase">
            Konversi Free ke Pro
          </p>
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
            Rasio Upgrade
          </span>
        </div>

        <p className="mt-2.5 text-2xl font-black text-emerald-700">
          {kpi.conversionRatePct}%
        </p>

        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#072c4d] to-[#D7AE46]"
            style={{
              width: `${Math.min(100, Math.max(kpi.conversionRatePct, 3))}%`,
            }}
          />
        </div>

        <p className="mt-1.5 text-[11px] font-medium text-slate-500">
          <strong className="text-slate-800">
            {kpi.everProParticipantsCount}
          </strong>{" "}
          dari {kpi.totalParticipantsCount} peserta berlangganan Pro
        </p>
      </div>
    </section>
  );
}
