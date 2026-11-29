import Link from "next/link";

export function UpgradeProCard({
  isAdmin,
  isPremium,
  pendingOrderCount,
}: {
  isAdmin: boolean;
  isPremium: boolean;
  pendingOrderCount: number;
}) {
  return (
    <section
      aria-label="Upgrade ke paket Pro"
      className="relative overflow-hidden rounded-2xl border border-sky-300/20 bg-[linear-gradient(145deg,#0c4f82_0%,#072c4d_58%,#04182b_100%)] p-5 text-white shadow-lg"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -bottom-10 h-36 w-36 rounded-full bg-sky-400/15"
      />

      <div className="relative z-10">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-white">
              {isAdmin
                ? "Panel Billing & Paket Pro"
                : isPremium
                  ? "Akses Pro Kamu Aktif!"
                  : "Upgrade to Pro"}
            </h2>
            <p className="mt-0.5 text-xs text-sky-100/80">
              {isAdmin
                ? `${pendingOrderCount} pembayaran menunggu verifikasi`
                : "Unlock all features"}
            </p>
          </div>
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/12 text-amber-300"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          </span>
        </div>

        <ul className="mt-4 space-y-2.5 border-t border-white/12 pt-3.5 text-xs font-medium text-sky-50">
          <li className="flex items-start gap-2.5">
            <svg
              className="mt-0.5 h-4 w-4 shrink-0 text-sky-300"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <span>Full akses soal try out</span>
          </li>
          <li className="flex items-start gap-2.5">
            <svg
              className="mt-0.5 h-4 w-4 shrink-0 text-sky-300"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <span>Module update full akses</span>
          </li>
          <li className="flex items-start gap-2.5">
            <svg
              className="mt-0.5 h-4 w-4 shrink-0 text-sky-300"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <span>Bimbingan langsung dengan alumni kedinasan</span>
          </li>
        </ul>

        <Link
          href="/dashboard/billing"
          className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#f04e18] px-4 text-xs font-bold text-white shadow-md transition hover:bg-[#d94110]"
        >
          <svg
            className="h-4 w-4 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
            <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
            <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
            <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
          </svg>
          <span>
            {isAdmin
              ? "Buka Verifikasi Billing"
              : isPremium
                ? "Perpanjang Paket Pro"
                : "Upgrade Now"}
          </span>
        </Link>
      </div>
    </section>
  );
}
