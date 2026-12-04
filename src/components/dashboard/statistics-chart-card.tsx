"use client";

import { useState } from "react";

export type ParticipantDailyProgressPoint = {
  dateKey: string;
  dayShort: string;
  dateFull: string;
  activitiesCount: number;
  modulesReadCount: number;
  tryoutsDoneCount: number;
};

export type ParticipantTryoutScorePoint = {
  attemptId: string;
  shortLabel: string;
  tryoutTitle: string;
  dateLabel: string;
  score: number;
  passingScore: number | null;
};

interface StatisticsChartCardProps {
  weeklyProgress: ParticipantDailyProgressPoint[];
  recentScores: ParticipantTryoutScorePoint[];
}

const SVG_W = 340;
const SVG_H = 165;
const X_START = 36;
const X_END = 320;
const Y_TOP = 26;
const Y_BOTTOM = 132;

function buildSmoothSvgPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    d += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export function StatisticsChartCard({
  weeklyProgress,
  recentScores,
}: StatisticsChartCardProps) {
  const [activeTab, setActiveTab] = useState<"PROGRESS" | "SCORE">("PROGRESS");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const isProgressTab = activeTab === "PROGRESS";

  // Siapkan titik plot berdasarkan tab aktif (100% dari database)
  const plotItems = isProgressTab
    ? weeklyProgress.map((d) => ({
        key: d.dateKey,
        xAxisLabel: d.dayShort,
        value: d.activitiesCount,
        pillText: `${d.activitiesCount}x`,
        tooltipTitle: d.dateFull,
        tooltipDetail: `${d.modulesReadCount} modul • ${d.tryoutsDoneCount} tryout`,
      }))
    : recentScores.map((s) => ({
        key: s.attemptId,
        xAxisLabel: s.shortLabel,
        value: s.score,
        pillText: `${s.score}`,
        tooltipTitle: s.tryoutTitle,
        tooltipDetail:
          s.passingScore !== null
            ? `${s.dateLabel} • Skor ${s.score} (PG ${s.passingScore})`
            : `${s.dateLabel} • Skor ${s.score}`,
      }));

  // Sumbu Y dinamis agar kurva proporsional untuk nilai kecil maupun ratusan
  const rawMax = plotItems.reduce((acc, it) => Math.max(acc, it.value), 0);
  const yMax = isProgressTab
    ? Math.max(4, Math.ceil(rawMax / 2) * 2)
    : Math.max(500, Math.ceil(rawMax / 100) * 100);

  const yTicks = [1, 0.75, 0.5, 0.25, 0].map((ratio) => ({
    y: Y_BOTTOM - ratio * (Y_BOTTOM - Y_TOP),
    label: Math.round(yMax * ratio),
  }));

  const coords = plotItems.map((item, idx) => {
    const count = plotItems.length;
    const x =
      count <= 1
        ? (X_START + X_END) / 2
        : X_START + (idx / (count - 1)) * (X_END - X_START);
    const clampedRatio = yMax > 0 ? Math.min(1, Math.max(0, item.value / yMax)) : 0;
    const y = Y_BOTTOM - clampedRatio * (Y_BOTTOM - Y_TOP);
    return { ...item, x, y };
  });

  const linePath = buildSmoothSvgPath(coords);
  const areaPath =
    coords.length >= 2
      ? `${linePath} L ${coords[coords.length - 1].x} ${Y_BOTTOM} L ${coords[0].x} ${Y_BOTTOM} Z`
      : "";

  const totalWeeklyActivities = weeklyProgress.reduce(
    (sum, d) => sum + d.activitiesCount,
    0,
  );
  const focusedItem = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <section
      aria-labelledby="your-stats-heading"
      className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2
            id="your-stats-heading"
            className="text-base font-extrabold text-slate-900"
          >
            Statistik Belajar
          </h2>

          <div
            role="tablist"
            aria-label="Pilih jenis grafik peserta"
            className="mt-1.5 flex items-center gap-3.5 text-xs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={isProgressTab}
              onClick={() => {
                setActiveTab("PROGRESS");
                setHoveredIdx(null);
              }}
              className={`relative cursor-pointer pb-1 font-extrabold transition ${
                isProgressTab
                  ? "text-[#072c4d]"
                  : "font-medium text-slate-400 hover:text-slate-700"
              }`}
            >
              Progres Belajar
              {isProgressTab && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#D7AE46]"
                />
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={!isProgressTab}
              onClick={() => {
                setActiveTab("SCORE");
                setHoveredIdx(null);
              }}
              className={`relative cursor-pointer pb-1 font-extrabold transition ${
                !isProgressTab
                  ? "text-[#072c4d]"
                  : "font-medium text-slate-400 hover:text-slate-700"
              }`}
            >
              Skor Tryout
              {!isProgressTab && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#D7AE46]"
                />
              )}
            </button>
          </div>
        </div>

        <span className="shrink-0 rounded-lg bg-[#0c4f82] px-2.5 py-1 text-[11px] font-bold text-white">
          {isProgressTab ? "7 Hari" : `${recentScores.length} Tryout`}
        </span>
      </div>

      {/* Info Tooltip Ringkas Saat Titik Di-hover atau Ringkasan Aktual */}
      <div className="mt-3 flex min-h-[26px] items-center justify-between rounded-xl bg-slate-50 px-3 py-1.5 text-[11px]">
        {focusedItem ? (
          <>
            <span className="truncate pr-2 font-bold text-[#072c4d]">
              {focusedItem.tooltipTitle}
            </span>
            <span className="shrink-0 font-extrabold text-[#9A701C]">
              {focusedItem.tooltipDetail}
            </span>
          </>
        ) : isProgressTab ? (
          <>
            <span className="text-slate-500">Aktivitas 7 hari terakhir</span>
            <span className="font-extrabold text-[#072c4d]">
              {totalWeeklyActivities} Aktivitas
            </span>
          </>
        ) : recentScores.length > 0 ? (
          <>
            <span className="truncate pr-2 text-slate-500">
              Terakhir: {recentScores[recentScores.length - 1]?.tryoutTitle}
            </span>
            <span className="shrink-0 font-extrabold text-[#9A701C]">
              Skor {recentScores[recentScores.length - 1]?.score ?? 0}
            </span>
          </>
        ) : (
          <span className="text-slate-500">
            Selesaikan simulasi tryout untuk melihat grafik skor.
          </span>
        )}
      </div>

      {/* Kanvas Grafik Real-Time */}
      {!isProgressTab && recentScores.length === 0 ? (
        <div className="mt-4 flex h-40 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 text-center">
          <p className="text-xs font-extrabold text-[#072c4d]">
            Belum Ada Riwayat Skor Tryout
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Skor dari simulasi CAT yang telah kamu kumpulkan akan otomatis tergambar di sini.
          </p>
        </div>
      ) : (
        <div className="mt-3">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="h-44 w-full overflow-visible select-none"
            role="img"
            aria-label={
              isProgressTab
                ? "Grafik progres aktivitas belajar 7 hari terakhir"
                : "Grafik riwayat skor simulasi tryout terakhir"
            }
          >
            <defs>
              <linearGradient id="participantStatFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0c4f82" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#0c4f82" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Garis bantu horizontal dinamis */}
            {yTicks.map((tick, idx) => (
              <g key={idx}>
                <text
                  x="2"
                  y={tick.y + 3.5}
                  className="fill-slate-400 text-[9.5px] font-semibold"
                >
                  {tick.label}
                </text>
                <line
                  x1="28"
                  y1={tick.y}
                  x2="330"
                  y2={tick.y}
                  stroke="#f1f5f9"
                  strokeWidth="1.5"
                />
              </g>
            ))}

            {/* Area & Kurva Halus */}
            {areaPath && <path d={areaPath} fill="url(#participantStatFill)" />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="#0c4f82"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            )}

            {/* Titik Data + Pill Nilai + Area Hover */}
            {coords.map((pt, idx) => {
              const active = hoveredIdx === idx;
              return (
                <g
                  key={pt.key}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x={pt.x - 17}
                    y={pt.y - 24}
                    width="34"
                    height="16"
                    rx="5"
                    fill={active ? "#F3D77D" : "#f1f5f9"}
                  />
                  <text
                    x={pt.x}
                    y={pt.y - 13}
                    textAnchor="middle"
                    className="fill-[#04182b] text-[9px] font-extrabold"
                  >
                    {pt.pillText}
                  </text>

                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={active ? "5.5" : "4.5"}
                    fill={active ? "#D7AE46" : "#0c4f82"}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />

                  <text
                    x={pt.x}
                    y="155"
                    textAnchor="middle"
                    className={`text-[10px] font-semibold ${
                      active ? "fill-[#072c4d] font-extrabold" : "fill-slate-500"
                    }`}
                  >
                    {pt.xAxisLabel}
                  </text>

                  {/* Hitbox transparan lebar agar mudah di-hover / tap */}
                  <rect
                    x={pt.x - 18}
                    y={Y_TOP - 16}
                    width="36"
                    height={SVG_H - Y_TOP + 12}
                    fill="transparent"
                  />
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
}
