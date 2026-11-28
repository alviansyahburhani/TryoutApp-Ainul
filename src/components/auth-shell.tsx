import type { ReactNode } from "react";

/**
 * Full-screen 1-layer layout dengan warna biru persis seperti Sidebar (#0c4f82 -> #072c4d -> #04182b)
 */
export function AuthShell({
  headline = "PLATFORM TRYOUT & MODUL",
  description = "Latih kemampuanmu dengan simulasi tryout terstruktur, pembahasan lengkap, dan modul materi terkurasi untuk meraih skor terbaik.",
  children,
}: {
  headline?: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="relative grid min-h-screen w-full overflow-hidden bg-white lg:grid-cols-12">
      {/* ================= PANEL KIRI: 3D SPHERES (WARNA BIRU SIDEBAR) ================= */}
      <aside
        aria-label="Informasi platform"
        className="relative flex flex-col justify-center px-8 py-14 text-white sm:px-14 lg:col-span-6 lg:px-20 lg:py-16"
      >
        {/* Lingkaran besar utama — gradasi persis Sidebar (#0c4f82 -> #072c4d -> #04182b) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -left-36 h-[540px] w-[540px] rounded-full bg-[radial-gradient(circle_at_30%_25%,#0c4f82_0%,#072c4d_55%,#04182b_100%)] shadow-[20px_15px_60px_rgba(4,24,43,0.35),inset_-24px_-24px_60px_rgba(0,0,0,0.42)] sm:h-[680px] sm:w-[680px] lg:-top-32 lg:-left-32 lg:h-[820px] lg:w-[820px]"
        />

        {/* Bola 3D Glossy Kiri Bawah */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-[radial-gradient(circle_at_32%_28%,#1166a8_0%,#072c4d_55%,#04182b_100%)] shadow-[0_22px_45px_rgba(4,24,43,0.5),inset_-12px_-14px_26px_rgba(0,0,0,0.42)] sm:h-56 sm:w-56"
        />

        {/* Bola 3D Glossy Tengah Bawah */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-6 -bottom-10 h-36 w-36 rounded-full bg-[radial-gradient(circle_at_30%_28%,#1166a8_0%,#072c4d_56%,#04182b_100%)] shadow-[0_24px_48px_rgba(4,24,43,0.5),inset_-10px_-12px_24px_rgba(0,0,0,0.38)] sm:right-12 sm:h-44 sm:w-44 lg:right-8"
        />

        {/* Konten Teks WELCOME */}
        <div className="relative z-10 max-w-md">
          <p className="text-4xl font-extrabold tracking-wider uppercase sm:text-5xl">
            WELCOME
          </p>
          <p className="mt-2.5 text-xs font-bold tracking-[0.22em] text-sky-100 uppercase sm:text-sm">
            {headline}
          </p>
          <p className="mt-4 text-xs leading-relaxed text-sky-50/90 sm:text-sm">
            {description}
          </p>
        </div>
      </aside>

      {/* ================= PANEL KANAN: FORM UTAMA ================= */}
      <main
        id="main-content"
        tabIndex={-1}
        className="relative flex flex-col justify-center px-6 py-12 focus:outline-none sm:px-12 lg:col-span-6 lg:px-16"
      >
        {/* Bola 3D dekoratif di pojok kanan bawah */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -bottom-14 h-40 w-40 rounded-full bg-[radial-gradient(circle_at_30%_28%,#1166a8_0%,#072c4d_58%,#04182b_100%)] shadow-[0_18px_40px_rgba(4,24,43,0.4),inset_-10px_-12px_22px_rgba(0,0,0,0.38)]"
        />

        <div className="relative z-10 mx-auto w-full max-w-md">
          {children}

          <p className="mt-8 text-center text-xs text-slate-600">
            Develop by{" "}
            <a
              href="https://alviansyah.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Portofolio pengembang alviansyah (buka di tab baru)"
              className="font-bold text-[#072c4d] underline-offset-2 transition hover:text-[#04182b] hover:underline"
            >
              alviansyah
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
