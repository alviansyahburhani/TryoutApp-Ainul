import Link from "next/link";
import { requireAuthUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

export default async function DashboardOverviewPage() {
  const user = await requireAuthUser();
  const isAdmin = user.role === "ADMIN";

  const [
    modules,
    tryouts,
    participantCount,
    pendingOrderCount,
    activeSubCount,
  ] = await Promise.all([
    prisma.module.findMany({
      where: isAdmin ? {} : { isPublished: true },
      orderBy: { sortOrder: "asc" },
      take: 4,
      include: {
        _count: { select: { chapters: true } },
      },
    }),
    prisma.tryout.findMany({
      where: isAdmin ? {} : { isPublished: true },
      orderBy: { sortOrder: "asc" },
      take: 6,
      include: {
        _count: { select: { questions: true, attempts: true } },
      },
    }),
    isAdmin
      ? prisma.user.count({ where: { role: "PARTICIPANT" } })
      : Promise.resolve(0),
    isAdmin
      ? prisma.order.count({ where: { status: "WAITING_VERIFICATION" } })
      : Promise.resolve(0),
    isAdmin
      ? prisma.subscription.count({
        where: { status: "ACTIVE", endsAt: { gt: new Date() } },
      })
      : Promise.resolve(0),
  ]);

  return (
    <div className="space-y-8">
      {/* Header Judul Halaman */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-extrabold text-slate-900">
            {isAdmin ? "Panel Administrator" : "My Dashboard"}
          </h1>
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#072c4d] text-white shadow-xs"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
            </svg>
          </span>
        </div>


      </div>

      {/* ==================== QUICK ACCESS CARDS ==================== */}
      <section aria-labelledby="quick-access-heading">
        <h2
          id="quick-access-heading"
          className="text-xs font-bold tracking-wider text-slate-600 uppercase"
        >
          QUICK ACCESS
        </h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Card 1: Highlight Deep Petrol Ocean Blue */}
          <Link
            href={isAdmin ? "/dashboard/billing" : "/dashboard/modules"}
            className="group relative flex flex-col justify-between rounded-2xl bg-[linear-gradient(145deg,#0c4f82_0%,#072c4d_58%,#04182b_100%)] p-5 text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg"
          >
            <div>
              <p className="text-xs font-bold tracking-wider text-sky-200 uppercase">
                {isAdmin ? "VERIFIKASI BILLING" : "STATUS AKUN"}
              </p>
              <p className="mt-2 text-2xl font-extrabold">
                {isAdmin
                  ? `${pendingOrderCount} Order`
                  : user.isPremium
                    ? "PREMIUM"
                    : "FREE PLAN"}
              </p>
            </div>
            <div className="mt-6">
              <p className="text-xs font-semibold text-sky-100">
                {isAdmin ? "Menunggu Approve" : "Akses Materi"}
              </p>
              <p className="mt-0.5 text-xs text-white/90">
                {isAdmin
                  ? "Klik untuk cek bukti bayar"
                  : user.isPremium
                    ? "Bebas akses seluruh modul & tryout"
                    : "Buka semua bab dengan upgrade"}
              </p>
            </div>
          </Link>

          {/* Card 2 */}
          <Link
            href="/dashboard/modules"
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[#072c4d]/40 hover:shadow-md"
          >
            <div>
              <p className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                MODUL MATERI
              </p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {modules.length} Modul
              </p>
            </div>
            <div className="mt-6">
              <p className="text-xs font-semibold text-slate-600">
                {isAdmin ? "Kelola & Batas Bab" : "Belajar Terstruktur"}
              </p>
              <p className="mt-0.5 text-xs font-bold text-[#072c4d]">
                {isAdmin ? "Atur bab gratis & premium" : "Baca materi & rangkuman"}
              </p>
            </div>
          </Link>

          {/* Card 3 */}
          <Link
            href="/dashboard/tryouts"
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[#072c4d]/40 hover:shadow-md"
          >
            <div>
              <p className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                PAKET TRYOUT
              </p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {tryouts.length} Tryout
              </p>
            </div>
            <div className="mt-6">
              <p className="text-xs font-semibold text-slate-600">
                {isAdmin ? "Bank Soal & Import" : "Riwayat Percobaan"}
              </p>
              <p className="mt-0.5 text-xs font-bold text-[#072c4d]">
                {isAdmin
                  ? "Import soal Excel / manual"
                  : `${user._count.attempts}x tryout telah dikerjakan`}
              </p>
            </div>
          </Link>

          {/* Card 4 */}
          <Link
            href={isAdmin ? "/dashboard/users" : "/dashboard/chat"}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[#072c4d]/40 hover:shadow-md"
          >
            <div>
              <p className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                {isAdmin ? "TOTAL PESERTA" : "BANTUAN & KONFIRMASI"}
              </p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {isAdmin
                  ? `${participantCount} User`
                  : "Chat Admin"}
              </p>
            </div>
            <div className="mt-6">
              <p className="text-xs font-semibold text-slate-600">
                {isAdmin ? `${activeSubCount} Premium Aktif` : "Kirim Bukti Bayar"}
              </p>
              <p className="mt-0.5 text-xs font-bold text-[#072c4d]">
                {isAdmin
                  ? "Kelola akun & akses peserta"
                  : "Hubungi admin via web chat"}
              </p>
            </div>
          </Link>
        </div>
      </section>

      {/* ==================== DAFTAR MODUL & TRYOUT ==================== */}
      <section aria-labelledby="all-items-heading">
        <div className="flex items-center justify-between">
          <h2
            id="all-items-heading"
            className="text-xs font-bold tracking-wider text-slate-600 uppercase"
          >
            DAFTAR MODUL &amp; TRYOUT TERBARU
          </h2>
          <Link
            href="/dashboard/modules"
            className="text-xs font-bold text-[#072c4d] hover:underline"
          >
            Lihat Semua
          </Link>
        </div>

        <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-bold text-slate-600">
                  <th className="px-5 py-3.5">Nama Materi / Tryout</th>
                  <th className="px-4 py-3.5">Tipe</th>
                  <th className="px-4 py-3.5">Batas Akses Gratis</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 text-xs">
                {modules.map((mod) => (
                  <tr
                    key={`mod-${mod.id}`}
                    className="transition hover:bg-blue-50/40"
                  >
                    <td className="px-5 py-3.5 font-bold text-slate-900">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#072c4d]/10 font-bold text-[#072c4d]">
                          📚
                        </span>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{mod.title}</p>
                          <p className="text-xs font-normal text-slate-600">
                            {mod._count.chapters} Bab Materi
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-600">
                      Modul
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      Gratis Bab 1–{mod.freeChapterLimit}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${mod.isPublished
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                          }`}
                      >
                        {mod.isPublished ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href="/dashboard/modules"
                        className="font-bold text-[#072c4d] hover:underline"
                      >
                        {isAdmin ? "Kelola" : "Buka"}
                      </Link>
                    </td>
                  </tr>
                ))}

                {tryouts.map((to) => (
                  <tr
                    key={`to-${to.id}`}
                    className="transition hover:bg-blue-50/40"
                  >
                    <td className="px-5 py-3.5 font-bold text-slate-900">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-100 font-bold text-[#072c4d]">
                          📝
                        </span>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{to.title}</p>
                          <p className="text-xs font-normal text-slate-600">
                            {to._count.questions} Soal • {to.durationMinutes} Menit
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-600">
                      Tryout
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      Gratis {to.freeAttemptLimit}x Percobaan
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${to.isPublished
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                          }`}
                      >
                        {to.isPublished ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href="/dashboard/tryouts"
                        className="font-bold text-[#072c4d] hover:underline"
                      >
                        {isAdmin ? "Kelola Soal" : "Mulai"}
                      </Link>
                    </td>
                  </tr>
                ))}

                {modules.length === 0 && tryouts.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-10 text-center text-sm text-slate-600"
                    >
                      {isAdmin
                        ? "Belum ada modul atau tryout. Klik tombol '+ Tambah Modul' atau '+ Import Tryout' untuk mulai membuat materi."
                        : "Belum ada modul atau tryout yang dipublikasikan oleh Admin."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
