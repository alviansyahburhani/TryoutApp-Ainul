import Link from "next/link";
import { requireAuthUser } from "@/lib/auth-guard";
import { prisma } from "@/lib/prisma";

export default async function TryoutsListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const user = await requireAuthUser();
  const isAdmin = user.role === "ADMIN";

  const dbTryouts = await prisma.tryout.findMany({
    where: isAdmin ? {} : { isPublished: true },
    orderBy: { sortOrder: "asc" },
    include: {
      _count: { select: { questions: true } },
    },
  });

  const normalizedQuery = q.trim().toLowerCase();
  const filteredTryouts = dbTryouts.filter((t) => {
    if (!normalizedQuery) return true;
    return (
      t.title.toLowerCase().includes(normalizedQuery) ||
      (t.category ?? "").toLowerCase().includes(normalizedQuery) ||
      (t.description ?? "").toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <div className="space-y-6">
      {/* Navigasi Breadcrumb + Tombol Back (< Dashboard / Simulasi Tryout) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-600"
        >
          <Link
            href="/dashboard"
            title="Kembali ke Dashboard"
            aria-label="Kembali ke Dashboard"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:border-[#072c4d] hover:bg-sky-50 hover:text-[#072c4d]"
          >
            <svg
              className="h-4 w-4"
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
          </Link>

          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 shadow-2xs">
            <Link
              href="/dashboard"
              className="text-slate-500 transition hover:text-[#072c4d]"
            >
              Dashboard
            </Link>
            <span aria-hidden="true" className="text-slate-300">
              /
            </span>
            <span className="font-extrabold text-[#072c4d]">
              Simulasi Tryout
            </span>
            {q.trim() && (
              <>
                <span aria-hidden="true" className="text-slate-300">
                  /
                </span>
                <span className="rounded-md bg-[#f04e18]/15 px-2 py-0.5 text-[11px] font-extrabold text-[#f04e18]">
                  &ldquo;{q.trim()}&rdquo;
                </span>
              </>
            )}
          </div>
        </nav>
      </div>

      {/* Daftar Paket Tryout atau Empty State */}
      {filteredTryouts.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTryouts.map((to) => (
            <article
              key={to.id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs"
            >
              <div>
                <div className="flex h-34 flex-col justify-between bg-[linear-gradient(135deg,#04182b_0%,#072c4d_55%,#0c4f82_100%)] p-4 text-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-block rounded-md bg-[#f04e18] px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-white uppercase">
                      {to.category ?? "SKD KEDINASAN"}
                    </span>
                    <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold">
                      {to.durationMinutes} Menit
                    </span>
                  </div>
                  <p className="line-clamp-2 text-sm leading-snug font-extrabold text-white">
                    {to.title}
                  </p>
                </div>

                <div className="p-4">
                  <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-[#072c4d]">
                    {to._count.questions} Soal CAT
                  </span>
                  <h2 className="mt-2 line-clamp-1 text-xs font-extrabold text-slate-900">
                    {to.title}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                    {to.description}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <p className="text-base font-extrabold text-slate-900">
            Belum Ada Simulasi Tryout
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-600">
            {q.trim()
              ? `Tidak ditemukan paket simulasi tryout untuk pencarian "${q.trim()}".`
              : "Simulasi tryout CAT belum ditambahkan. Kita dapat melengkapi fitur tambah & import soal tryout berikutnya."}
          </p>
        </div>
      )}
    </div>
  );
}
