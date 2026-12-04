import Link from "next/link";

export type ModuleCardItem = {
  id: string;
  slug?: string;
  title: string;
  category: string;
  authorName?: string;
  description: string;
  coverUrl?: string | null;
  chapterCount: number;
  freeLimit: number;
  themeIdx: number;
};

const CARD_GRADIENTS = [
  "bg-[linear-gradient(135deg,#04182b_0%,#072c4d_55%,#0c4f82_100%)]",
  "bg-[linear-gradient(135deg,#072c4d_0%,#0f5c9c_60%,#167ac6_100%)]",
  "bg-[linear-gradient(135deg,#06233d_0%,#0b4373_55%,#1268ad_100%)]",
];

export function ModuleCardsSection({
  modules,
}: {
  modules: ModuleCardItem[];
  isPremium?: boolean;
}) {
  return (
    <section aria-labelledby="my-modules-heading">
      <div className="flex items-center justify-between">
        <h2
          id="my-modules-heading"
          className="text-base font-extrabold text-slate-900"
        >
          Modul Pembelejaran
        </h2>
        <Link
          href="/dashboard/modules"
          className="rounded-full border border-slate-200 bg-white px-3.5 py-1 text-xs font-bold text-[#072c4d] transition hover:bg-slate-50"
        >
          Lihat Semua
        </Link>
      </div>

      {modules.length > 0 ? (
        <div className="mt-3.5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {modules.map((mod) => (
            <article
              key={mod.id}
              className="relative flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div>
                {/* Cover Biru + Pita Lipat 3D di Kiri Atas (Persis Gambar Referensi) */}
                <div className="relative h-34">
                  {/* Pita Lipat 3D (Folded Left Ribbon Badge) yang Menempel & Melipat di Tepi Kiri Card */}
                  <div className="absolute top-3.5 -left-2 z-20 select-none">
                    <div className="flex items-center rounded-r-full bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_58%,#B88928_100%)] px-3.5 py-1 text-[11px] font-extrabold tracking-wide text-[#04182b] shadow-[0_4px_10px_rgba(215,174,70,0.4)]">
                      <span>{mod.category}</span>
                    </div>
                    {/* Segitiga Lipatan Bawah Pita (3D Fold) */}
                    <span
                      aria-hidden="true"
                      className="block h-0 w-0 border-t-[7px] border-t-[#7A5915] border-l-[8px] border-l-transparent"
                    />
                  </div>

                  <div
                    className={`relative flex h-full flex-col justify-between overflow-hidden rounded-t-2xl p-4 text-white ${CARD_GRADIENTS[mod.themeIdx % 3]}`}
                  >
                    {mod.coverUrl && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 right-0 w-[72%]"
                      >
                        <img
                          src={mod.coverUrl}
                          alt=""
                          style={{
                            WebkitMaskImage:
                              "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.2) 25%, rgba(0,0,0,0.8) 60%, black 90%)",
                            maskImage:
                              "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.2) 25%, rgba(0,0,0,0.8) 60%, black 90%)",
                          }}
                          className="h-full w-full object-cover object-center opacity-85"
                        />
                      </div>
                    )}

                    <div className="relative z-10 flex justify-end">
                      <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                        {mod.freeLimit > 0
                          ? `Gratis Bab 1–${mod.freeLimit}`
                          : "Premium"}
                      </span>
                    </div>

                    <p className="relative z-10 mt-auto line-clamp-2 max-w-[78%] pt-3 text-xs leading-snug font-extrabold text-white drop-shadow-2xs">
                      {mod.title}
                    </p>
                  </div>
                </div>

                {/* Judul & Deskripsi */}
                <div className="p-4 pb-2">
                  <h3 className="line-clamp-2 text-xs leading-relaxed font-extrabold text-slate-900">
                    {mod.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-600">
                    {mod.description}
                  </p>
                </div>
              </div>

              {/* Footer Kartu: Info Pembuat Modul Dinamis & Tombol Bulat Play */}
              <div className="mt-2 flex items-center justify-between border-t border-slate-100 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#072c4d] text-[11px] font-bold text-white uppercase"
                  >
                    {(mod.authorName || "Tim Mentor Alumni")
                      .trim()
                      .charAt(0)
                      .toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-bold text-slate-800">
                      {mod.authorName || "Tim Mentor Alumni"}
                    </p>
                  </div>
                </div>

                <Link
                  href={
                    mod.slug
                      ? `/dashboard/modules/${mod.slug}`
                      : "/dashboard/modules"
                  }
                  aria-label={`Buka ${mod.title}`}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0c4f82] text-white shadow-xs transition hover:bg-[#072c4d]"
                >
                  <svg
                    className="h-3.5 w-3.5 translate-x-0.5"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-3.5 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <p className="text-sm font-extrabold text-slate-900">
            Belum Ada Modul Materi
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-600">
            Admin sedang menyiapkan modul materi terbaru. Silakan cek kembali nanti.
          </p>
        </div>
      )}
    </section>
  );
}
