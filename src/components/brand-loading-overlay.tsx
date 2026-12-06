import { useId } from "react";

export function BrandLoadingOverlay({
  label = "Memuat halaman...",
  inline = false,
  size = "md",
}: {
  label?: string;
  inline?: boolean;
  size?: "sm" | "md";
}) {
  const gradientId = useId();
  const outerSize = size === "sm" ? "h-16 w-16" : "h-24 w-24";
  const logoSize = size === "sm" ? "h-10 w-10" : "h-16 w-16";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={
        inline
          ? "flex flex-1 flex-col items-center justify-center px-4 py-10 transition-all"
          : "fixed inset-0 z-[85] flex min-h-screen flex-col items-center justify-center bg-white/75 px-4 backdrop-blur-md transition-all"
      }
    >
      <div className={`relative flex ${outerSize} items-center justify-center`}>
        {/* Pendar halus di belakang logo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 rounded-full bg-[#072c4d]/10 blur-md"
        />

        {/* Cincin loading halus berujung bulat yang mengelilingi logo */}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          className="pointer-events-none absolute inset-0 h-full w-full animate-spin"
        >
          <defs>
            <linearGradient
              id={gradientId}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#072c4d" />
              <stop offset="65%" stopColor="#0c4f82" />
              <stop offset="100%" stopColor="#d4a73c" />
            </linearGradient>
          </defs>
          {/* Jalur lingkaran dasar tipis */}
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="4.5"
          />
          {/* Busur aktif berputar mengelilingi logo */}
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray="195 285"
          />
        </svg>

        {/* Logo utama tetap tegak di tengah */}
        <img
          src="/logo.webp"
          alt=""
          width={64}
          height={64}
          aria-hidden="true"
          className={`relative z-10 ${logoSize} rounded-full object-contain drop-shadow-xs select-none`}
        />
      </div>

      {label && (
        <p className="mt-3.5 text-sm font-bold tracking-wide text-[#072c4d]">
          {label}
        </p>
      )}
      <span className="sr-only">Mohon tunggu, halaman sedang dimuat.</span>
    </div>
  );
}
