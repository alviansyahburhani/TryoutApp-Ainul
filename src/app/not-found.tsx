"use client";

import { usePathname, useRouter } from "next/navigation";
import { AccessibleLottie } from "@/components/lottie-player";

export default function NotFoundPage() {
  const router = useRouter();
  const pathname = usePathname();

  // Tentukan tujuan fallback cerdas berdasarkan jalur URL tempat user berada
  const fallbackHref = pathname?.startsWith("/admin") ? "/admin" : "/dashboard";

  function handleGoBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(fallbackHref);
    }
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-white px-6 py-12 text-center"
    >
      {/* Bola 3D Navy Dekoratif Kiri Atas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-[radial-gradient(circle_at_30%_25%,#244b82_0%,#072c4d_58%,#071429_100%)] shadow-[20px_15px_50px_rgba(7,20,41,0.25)]"
      />
      {/* Bola 3D Navy Dekoratif Kanan Bawah */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -bottom-16 h-52 w-52 rounded-full bg-[radial-gradient(circle_at_30%_28%,#3563a3_0%,#112c54_58%,#061326_100%)] shadow-[0_18px_40px_rgba(7,21,43,0.3)]"
      />

      <div className="relative z-10 mx-auto max-w-md">
        {/* Animasi Lottie dari /public/animations/404.json */}
        <AccessibleLottie
          src="/animations/404.json"
          alt="Ilustrasi animasi halaman tidak ditemukan"
          className="mx-auto h-52 w-72"
        />

        <p className="mt-2 text-6xl font-black tracking-tight text-[#072c4d]">
          404
        </p>
        <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
          Halaman Tidak Ditemukan
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Maaf, halaman yang kamu cari tidak tersedia, sudah dipindahkan, atau alamat URL yang diketik kurang tepat.
        </p>

        <div className="mt-7 flex justify-center">
          <button
            type="button"
            onClick={handleGoBack}
            className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#072c4d] px-7 text-sm font-bold text-white shadow-md transition hover:bg-[#04182b]"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
            Kembali ke Halaman Sebelumnya
          </button>
        </div>
      </div>
    </main>
  );
}
