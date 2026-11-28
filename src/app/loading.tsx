export default function GlobalLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex min-h-screen flex-col items-center justify-center bg-white px-4"
    >
      <div
        aria-hidden="true"
        className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-[#0f274c]"
      />
      <p className="mt-4 text-sm font-semibold text-[#0f274c]">
        Memuat halaman...
      </p>
      <span className="sr-only">Mohon tunggu, halaman sedang dimuat.</span>
    </div>
  );
}
