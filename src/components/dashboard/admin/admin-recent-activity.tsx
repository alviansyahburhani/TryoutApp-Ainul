import Link from "next/link";
import {
  formatRelativeTimeId,
  type AdminActivityFeedItem,
} from "@/components/dashboard/admin/admin-dashboard-types";

function getActivityBadgeStyle(kind: AdminActivityFeedItem["kind"]): {
  label: string;
  className: string;
} {
  switch (kind) {
    case "ORDER_APPROVED":
    case "PLAN_GRANTED":
      return {
        label: "Lunas",
        className: "bg-emerald-100 text-emerald-900",
      };
    case "ORDER_CHECKOUT":
      return {
        label: "Order",
        className: "bg-amber-100 text-amber-900",
      };
    case "ORDER_REJECTED":
    case "ORDER_CANCELLED":
      return {
        label: "Batal",
        className: "bg-red-100 text-red-800",
      };
    case "TRYOUT_FINISHED":
      return {
        label: "Tryout",
        className: "bg-sky-100 text-[#072c4d]",
      };
    case "MODULE_STUDIED":
      return {
        label: "Modul",
        className: "bg-indigo-100 text-indigo-900",
      };
    default:
      return {
        label: "Akun",
        className: "bg-slate-100 text-slate-700",
      };
  }
}

export function AdminRecentActivity({
  items,
}: {
  items: AdminActivityFeedItem[];
}) {
  return (
    <section
      aria-label="Aktivitas terbaru peserta dan transaksi"
      className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
        <div>
          <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
            Aktivitas Terbaru
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Pantauan langsung pendaftaran, transaksi, &amp; belajar peserta
          </p>
        </div>
        <Link
          href="/dashboard/users"
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-extrabold text-[#072c4d] transition hover:border-[#072c4d] hover:bg-sky-50"
        >
          Semua Pengguna
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-500">
          Belum ada aktivitas peserta yang tercatat.
        </p>
      ) : (
        <div className="mt-3.5 divide-y divide-slate-100">
          {items.map((act) => {
            const badge = getActivityBadgeStyle(act.kind);
            return (
              <Link
                key={act.id}
                href={act.href}
                className="flex items-start justify-between gap-3 py-3 transition first:pt-0 last:pb-0 hover:opacity-85"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <span
                    className={`mt-0.5 shrink-0 rounded-md px-2 py-0.5 text-[10px] font-black ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900">
                      {act.title}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {act.subtitle}
                    </p>
                  </div>
                </div>

                <span className="shrink-0 text-[10px] font-semibold whitespace-nowrap text-slate-400">
                  {formatRelativeTimeId(act.timestampIso)}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
