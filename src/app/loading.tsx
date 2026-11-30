export default function GlobalLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="fixed inset-0 z-[80] flex min-h-screen flex-col items-center justify-center bg-white/70 px-4 backdrop-blur-md"
    >
      <div
        aria-hidden="true"
        className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-[#072c4d]"
      />
      <p className="mt-4 text-sm font-semibold text-[#072c4d]">
        Memuat halaman...
      </p>
      <span className="sr-only">Mohon tunggu, halaman sedang dimuat.</span>
    </div>
  );
}

