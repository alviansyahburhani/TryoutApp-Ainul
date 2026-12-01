import Link from "next/link";
import type { AdminExpiringSubscriptionItem } from "@/components/dashboard/admin/admin-dashboard-types";

export function AdminExpiringSubsCard({
  items,
}: {
  items: AdminExpiringSubscriptionItem[];
}) {
  return (
    <section
      aria-label="Langganan Pro yang habis dalam 7 hari"
      className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
        <div>
          <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
            Langganan Habis &le; 7 Hari
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Ingatkan lebih awal lewat Chat untuk perpanjangan
          </p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-black ${
            items.length > 0
              ? "bg-amber-100 text-amber-900"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          {items.length} Member
        </span>
      </div>

      {items.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center">
          <p className="text-xs font-bold text-slate-700">
            Belum ada member Pro yang masa aktifnya berakhir dalam 7 hari ke
            depan.
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Daftar otomatis terisi saat sisa durasi Pro peserta tinggal 7 hari
            atau kurang.
          </p>
        </div>
      ) : (
        <div className="mt-3.5 divide-y divide-slate-100">
          {items.map((sub) => (
            <div
              key={sub.subscriptionId}
              className="flex flex-wrap items-center justify-between gap-2.5 py-3 first:pt-0 last:pb-0"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="truncate text-xs font-extrabold text-slate-900">
                    {sub.userName}
                  </p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                      sub.daysLeft <= 2
                        ? "bg-red-100 text-red-800"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    Sisa {sub.daysLeft} hari
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-slate-500">
                  {sub.planName} • {sub.userEmail}
                </p>
              </div>

              <Link
                href={`/dashboard/chat?userId=${encodeURIComponent(sub.userId)}`}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl bg-[#072c4d] px-3 text-[11px] font-extrabold text-white shadow-2xs transition hover:bg-[#04182b]"
              >
                <svg
                  className="h-3.5 w-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  aria-hidden="true"
                >
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <span>Chat</span>
              </Link>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
