function CircularStatCard({
  valueText,
  label,
  percent,
}: {
  valueText: string;
  label: string;
  percent: number;
}) {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(8, percent));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs">
      <div className="relative flex h-13 w-13 shrink-0 items-center justify-center">
        <svg className="h-13 w-13 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
          <circle
            cx="28"
            cy="28"
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="5"
          />
          <circle
            cx="28"
            cy="28"
            r={radius}
            fill="none"
            stroke="#0c4f82"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>
        <span className="absolute text-[11px] font-extrabold text-[#072c4d]">
          {valueText}
        </span>
      </div>
      <p className="text-xs leading-snug font-bold text-slate-700">{label}</p>
    </div>
  );
}

export function CircularStatsGrid({
  completedTryouts,
  totalTryouts,
  studiedModules,
  totalModules,
  bestScore,
  accessStatusLabel,
  isPremium,
}: {
  completedTryouts: number;
  totalTryouts: number;
  studiedModules: number;
  totalModules: number;
  bestScore: number;
  accessStatusLabel: string;
  isPremium: boolean;
}) {
  const tryoutPercent =
    totalTryouts > 0 ? Math.round((completedTryouts / totalTryouts) * 100) : 0;
  const modulePercent =
    totalModules > 0 ? Math.round((studiedModules / totalModules) * 100) : 0;

  return (
    <section
      aria-label="Ringkasan progres belajar"
      className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2"
    >
      <CircularStatCard
        valueText={`${completedTryouts}/${totalTryouts}`}
        label="Tryout selesai"
        percent={tryoutPercent}
      />
      <CircularStatCard
        valueText={`${studiedModules}/${totalModules}`}
        label="Modul dipelajari"
        percent={modulePercent}
      />
      <CircularStatCard
        valueText={`${bestScore}`}
        label="Target / Skor Terbaik"
        percent={bestScore > 0 ? Math.min(100, Math.round((bestScore / 550) * 100)) : 0}
      />
      <CircularStatCard
        valueText={accessStatusLabel}
        label="Status Akses Akun"
        percent={isPremium ? 100 : 35}
      />
    </section>
  );
}
