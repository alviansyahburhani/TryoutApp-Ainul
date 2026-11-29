import Link from "next/link";

export type TryoutCardItem = {
  id: string;
  title: string;
  category: string;
  description: string;
  questionCount: number;
  durationMinutes: number;
  freeAttemptLimit: number;
  themeIdx: number;
};

const CARD_GRADIENTS = [
  "bg-[linear-gradient(135deg,#072c4d_0%,#0f5c9c_60%,#167ac6_100%)]",
  "bg-[linear-gradient(135deg,#06233d_0%,#0b4373_55%,#1268ad_100%)]",
];

export function TryoutCardsSection({
  tryouts,
  isAdmin,
}: {
  tryouts: TryoutCardItem[];
  isPremium?: boolean;
  isAdmin: boolean;
}) {
  const twoTryouts = tryouts.slice(0, 2);

  return (
    <section aria-labelledby="popular-tryouts-heading">
      <div className="flex items-center justify-between">
        <h2
          id="popular-tryouts-heading"
          className="text-base font-extrabold text-slate-900"
        >
          Paket Simulasi Tryout
        </h2>
        <Link
          href="/dashboard/tryouts"
          className="rounded-full border border-slate-200 bg-white px-3.5 py-1 text-xs font-bold text-[#072c4d] transition hover:bg-slate-50"
        >
          Lihat Semua
        </Link>
      </div>

      <div className="mt-3.5 grid grid-cols-1 gap-4 md:grid-cols-2">
        {twoTryouts.map((to, idx) => (
          <article
            key={to.id}
            className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div>
              {/* Cover Biru Mentok Kiri, Kanan, dan Atas Card */}
              <div
                className={`flex h-32 items-end p-4 text-white ${CARD_GRADIENTS[idx % 2]}`}
              >
                <p className="line-clamp-2 text-sm leading-snug font-extrabold text-white">
                  {to.title}
                </p>
              </div>

              {/* Konten Teks */}
              <div className="p-4 pb-2">
                <h3 className="line-clamp-1 text-sm font-extrabold text-slate-900">
                  {to.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                  {to.description}
                </p>
              </div>
            </div>

            {/* Footer Kartu: Tombol Mulai Tryout */}
            <div className="flex items-center justify-end px-4 pt-2 pb-4">
              <Link
                href="/dashboard/tryouts"
                className="rounded-full bg-[#0c4f82] px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#072c4d]"
              >
                {isAdmin ? "Kelola Soal" : "Mulai Tryout"}
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
