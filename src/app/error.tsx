"use client";

import { AccessibleLottie } from "@/components/lottie-player";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      role="alert"
      aria-live="assertive"
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-white px-6 py-12 text-center"
    >
      {/* Bola 3D Navy Dekoratif */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-[radial-gradient(circle_at_30%_25%,#244b82_0%,#072c4d_58%,#071429_100%)]"
      />

      <div className="relative z-10 mx-auto max-w-md">
        <AccessibleLottie
          src="/animations/error.json"
          alt="Ilustrasi animasi terjadi gangguan sistem"
          className="mx-auto h-44 w-56"
        />

        <h1 className="mt-3 text-2xl font-extrabold text-slate-900">
          Terjadi Kendala Teknis
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Sistem sedang mengalami gangguan sesaat atau koneksi terputus. Silakan coba muat ulang halaman ini.
        </p>
        {error?.digest && (
          <p className="mt-1 font-mono text-xs text-slate-500">
            Kode referensi: {error.digest}
          </p>
        )}

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="flex h-12 cursor-pointer items-center justify-center rounded-xl bg-[#072c4d] px-7 text-sm font-bold text-white shadow-md transition hover:bg-[#04182b]"
          >
            Muat Ulang Halaman
          </button>
        </div>
      </div>
    </main>
  );
}
