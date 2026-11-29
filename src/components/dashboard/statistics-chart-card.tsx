const WEEKLY_POINTS = [
  { x: 35, y: 130, label: "0h", day: "mon" },
  { x: 82, y: 95, label: "1,5h", day: "tue" },
  { x: 130, y: 68, label: "2,5h", day: "wed" },
  { x: 178, y: 105, label: "1h", day: "thu" },
  { x: 226, y: 30, label: "4h", day: "fri" },
  { x: 274, y: 56, label: "3h", day: "sat" },
  { x: 322, y: 82, label: "2h", day: "sun" },
];

export function StatisticsChartCard() {
  return (
    <section
      aria-labelledby="your-stats-heading"
      className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
    >
      <div className="flex items-center justify-between">
        <div>
          <h2
            id="your-stats-heading"
            className="text-base font-extrabold text-slate-900"
          >
            Your statistics
          </h2>
          <div className="mt-1 flex items-center gap-4 text-xs">
            <span className="font-bold text-slate-900">Progres Belajar</span>
            <span className="font-medium text-slate-500">Skor Tryout</span>
          </div>
        </div>

        <span className="rounded-lg bg-[#0c4f82] px-3 py-1 text-xs font-bold text-white">
          Weekly
        </span>
      </div>

      {/* SVG Smooth Curve Chart (Senin - Minggu) */}
      <div className="mt-5">
        <svg
          viewBox="0 0 340 165"
          className="h-44 w-full overflow-visible"
          role="img"
          aria-label="Grafik aktivitas belajar mingguan Senin sampai Minggu"
        >
          {/* Garis bantu horizontal (0 - 5) */}
          {[0, 1, 2, 3, 4].map((row) => {
            const y = 20 + row * 28;
            const labelVal = 5 - row;
            return (
              <g key={row}>
                <text
                  x="4"
                  y={y + 4}
                  className="fill-slate-400 text-[10px] font-semibold"
                >
                  {labelVal}
                </text>
                <line
                  x1="24"
                  y1={y}
                  x2="330"
                  y2={y}
                  stroke="#f1f5f9"
                  strokeWidth="1.5"
                />
              </g>
            );
          })}

          {/* Kurva Halus (Smooth Bezier Curve) */}
          <path
            d="M 35 130 C 55 125, 65 95, 82 95 C 100 95, 112 68, 130 68 C 148 68, 162 105, 178 105 C 195 105, 210 30, 226 30 C 242 30, 258 56, 274 56 C 290 56, 305 82, 322 82"
            fill="none"
            stroke="#0c4f82"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Titik Data + Tooltip Pill di Atas Titik */}
          {WEEKLY_POINTS.map((pt) => (
            <g key={pt.day}>
              <rect
                x={pt.x - 16}
                y={pt.y - 24}
                width="32"
                height="16"
                rx="5"
                fill="#f1f5f9"
              />
              <text
                x={pt.x}
                y={pt.y - 13}
                textAnchor="middle"
                className="fill-slate-800 text-[9px] font-extrabold"
              >
                {pt.label}
              </text>

              <circle
                cx={pt.x}
                cy={pt.y}
                r="4.5"
                fill="#0c4f82"
                stroke="#ffffff"
                strokeWidth="2"
              />

              <text
                x={pt.x}
                y="156"
                textAnchor="middle"
                className="fill-slate-500 text-[10px] font-semibold"
              >
                {pt.day}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </section>
  );
}
