import Link from "next/link";
import type {
  AdminDraftContentItem,
  AdminModulePerformanceItem,
  AdminTryoutPerformanceItem,
} from "@/components/dashboard/admin/admin-dashboard-types";

export function AdminContentPerformance({
  topTryouts,
  topModules,
  draftContents,
}: {
  topTryouts: AdminTryoutPerformanceItem[];
  topModules: AdminModulePerformanceItem[];
  draftContents: AdminDraftContentItem[];
}) {
  return (
    <section aria-label="Performa konten dan pengingat draft" className="space-y-4">
      {/* Pengingat Konten yang Masih Berstatus Draft (Belum Dipublikasikan) */}
      {draftContents.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <p className="text-xs font-extrabold text-amber-950">
                Pengingat: Ada {draftContents.length} Konten Masih Berstatus
                Draft (Belum Tampil ke Peserta)
              </p>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-2">
            {draftContents.map((d) => (
              <Link
                key={`${d.type}-${d.id}`}
                href={
                  d.type === "TRYOUT"
                    ? `/dashboard/tryouts/${d.slug}`
                    : `/dashboard/modules/${d.slug}`
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-800 shadow-2xs transition hover:border-[#072c4d] hover:text-[#072c4d]"
              >
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-black text-amber-900">
                  {d.type === "TRYOUT" ? "TRYOUT" : "MODUL"}
                </span>
                <span className="max-w-[200px] truncate">{d.title}</span>
                <span className="text-slate-400">({d.itemCountLabel})</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Grid 2 Kolom: Performa Tryout CAT vs Performa Modul Materi */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* Kartu Performa Simulasi Tryout */}
        <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Performa Simulasi Tryout
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Jumlah pengerjaan, rata-rata skor, &amp; kelulusan PG
              </p>
            </div>
            <Link
              href="/dashboard/tryouts"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-extrabold text-[#072c4d] transition hover:border-[#072c4d] hover:bg-sky-50"
            >
              Kelola Tryout
            </Link>
          </div>

          {topTryouts.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              Belum ada paket simulasi tryout yang dibuat.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {topTryouts.map((t) => (
                <Link
                  key={t.id}
                  href={`/dashboard/tryouts/${t.slug}`}
                  className="flex items-center justify-between gap-3 py-3 transition first:pt-0 last:pb-0 hover:opacity-85"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="shrink-0 rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-extrabold text-[#072c4d]">
                        {t.category}
                      </span>
                      {!t.isPublished && (
                        <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-black text-amber-900">
                          DRAFT
                        </span>
                      )}
                      <p className="truncate text-xs font-extrabold text-slate-900">
                        {t.title}
                      </p>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {t.questionCount} soal •{" "}
                      {t.avgScore !== null
                        ? `Rata-rata skor: ${t.avgScore}`
                        : "Belum dikerjakan"}
                      {t.passRatePct !== null
                        ? ` • Lulus PG: ${t.passRatePct}%`
                        : ""}
                    </p>
                  </div>

                  <span className="shrink-0 rounded-xl bg-slate-100 px-2.5 py-1 text-xs font-black text-[#072c4d]">
                    {t.attemptsCount}x
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Kartu Performa Modul Materi */}
        <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Modul Paling Banyak Dibuka
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Minat baca peserta berdasarkan modul materi PDF
              </p>
            </div>
            <Link
              href="/dashboard/modules"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-extrabold text-[#072c4d] transition hover:border-[#072c4d] hover:bg-sky-50"
            >
              Kelola Modul
            </Link>
          </div>

          {topModules.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              Belum ada modul materi yang dibuat.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {topModules.map((m) => (
                <Link
                  key={m.id}
                  href={`/dashboard/modules/${m.slug}`}
                  className="flex items-center justify-between gap-3 py-3 transition first:pt-0 last:pb-0 hover:opacity-85"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="shrink-0 rounded bg-[#F3D77D]/25 px-1.5 py-0.5 text-[10px] font-extrabold text-[#8A6418]">
                        {m.category}
                      </span>
                      {!m.isPublished && (
                        <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-black text-amber-900">
                          DRAFT
                        </span>
                      )}
                      <p className="truncate text-xs font-extrabold text-slate-900">
                        {m.title}
                      </p>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Total {m.chapterCount} bab PDF tersedia
                    </p>
                  </div>

                  <span className="shrink-0 rounded-xl bg-sky-50 px-2.5 py-1 text-xs font-black text-[#072c4d]">
                    {m.readersCount} Pembaca
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
