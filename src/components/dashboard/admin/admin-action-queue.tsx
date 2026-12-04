import Link from "next/link";
import type { AdminActionQueueData } from "@/components/dashboard/admin/admin-dashboard-types";

export function AdminActionQueue({ data }: { data: AdminActionQueueData }) {
  if (data.totalTasksCount === 0) {
    return (
      <section
        aria-label="Status tugas menunggu"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200/90 bg-gradient-to-r from-emerald-50/80 via-white to-emerald-50/40 px-5 py-3.5 shadow-2xs"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-2xs">
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </span>
          <div>
            <p className="text-xs font-extrabold text-emerald-950 sm:text-sm">
              Semua Beres — Tidak Ada Tugas yang Menunggu
            </p>
            <p className="text-[11px] font-medium text-slate-600">
              Tidak ada bukti bayar antre, pesan belum dibalas, pesanan hampir
              hangus, maupun akun terkunci saat ini.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/billing"
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#072c4d] transition hover:border-[#072c4d] hover:bg-sky-50"
          >
            Buka Billing
          </Link>
          <Link
            href="/dashboard/chat"
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#072c4d] transition hover:border-[#072c4d] hover:bg-sky-50"
          >
            Buka Inbox Chat
          </Link>
        </div>
      </section>
    );
  }

  const items = [
    {
      key: "verify",
      label: "Bukti Bayar Menunggu Accept",
      count: data.waitingVerificationCount,
      unit: "Pesanan",
      desc: "Siap diperiksa & diterbitkan Invoice PDF",
      href: "/dashboard/billing",
      urgent: data.waitingVerificationCount > 0,
      accentClass:
        data.waitingVerificationCount > 0
          ? "border-amber-300 bg-gradient-to-br from-amber-50 to-white"
          : "border-slate-200/90 bg-white",
      badgeClass:
        data.waitingVerificationCount > 0
          ? "bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] text-[#04182b]"
          : "bg-slate-100 text-slate-500",
    },
    {
      key: "chat",
      label: "Chat Belum Dibalas",
      count: data.unreadParticipantChatsCount,
      unit: "Pesan",
      desc: "Pertanyaan atau konfirmasi dari peserta",
      href: "/dashboard/chat",
      urgent: data.unreadParticipantChatsCount > 0,
      accentClass:
        data.unreadParticipantChatsCount > 0
          ? "border-sky-300 bg-gradient-to-br from-sky-50 to-white"
          : "border-slate-200/90 bg-white",
      badgeClass:
        data.unreadParticipantChatsCount > 0
          ? "bg-[#072c4d] text-white"
          : "bg-slate-100 text-slate-500",
    },
    {
      key: "expiring-order",
      label: "Pesanan Hampir Hangus (< 3 Jam)",
      count: data.expiringSoonOrdersCount,
      unit: "Checkout",
      desc: "Bisa diingatkan via Chat sebelum expired",
      href: "/dashboard/billing",
      urgent: data.expiringSoonOrdersCount > 0,
      accentClass:
        data.expiringSoonOrdersCount > 0
          ? "border-[#D7AE46]/60 bg-gradient-to-br from-[#F3D77D]/20 to-white"
          : "border-slate-200/90 bg-white",
      badgeClass:
        data.expiringSoonOrdersCount > 0
          ? "bg-amber-500 text-slate-950"
          : "bg-slate-100 text-slate-500",
    },
    {
      key: "locked-users",
      label: "Akun Terkunci / Dibekukan",
      count: data.lockedOrBannedUsersCount,
      unit: "Akun",
      desc: "Kelola buka kunci login atau status ban",
      href: "/dashboard/users",
      urgent: data.lockedOrBannedUsersCount > 0,
      accentClass:
        data.lockedOrBannedUsersCount > 0
          ? "border-red-200 bg-gradient-to-br from-red-50/70 to-white"
          : "border-slate-200/90 bg-white",
      badgeClass:
        data.lockedOrBannedUsersCount > 0
          ? "bg-red-600 text-white"
          : "bg-slate-100 text-slate-500",
    },
  ];

  return (
    <section aria-label="Daftar tugas yang menunggu" className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#D7AE46]" />
          <h2 className="text-sm font-extrabold text-slate-900">
            Perlu Tindakan Segera ({data.totalTasksCount})
          </h2>
        </div>
        <span className="text-[11px] font-semibold text-slate-500">
          Klik kartu untuk langsung menindaklanjuti
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            className={`group flex flex-col justify-between rounded-2xl border p-4 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md ${item.accentClass}`}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-extrabold text-slate-800">
                  {item.label}
                </p>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ${item.badgeClass}`}
                >
                  {item.urgent ? "Prioritas" : "Aman"}
                </span>
              </div>

              <p className="mt-2.5 text-2xl font-black text-slate-900">
                {item.count}{" "}
                <span className="text-xs font-bold text-slate-500">
                  {item.unit}
                </span>
              </p>
            </div>

            <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
              <span className="truncate text-slate-500">{item.desc}</span>
              <svg
                className="h-4 w-4 shrink-0 text-[#072c4d] transition-transform group-hover:translate-x-0.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
