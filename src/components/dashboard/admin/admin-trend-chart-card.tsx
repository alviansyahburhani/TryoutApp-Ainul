"use client";

import { useMemo, useRef, useState, type MouseEvent, type TouchEvent } from "react";
import type { AdminDailyTrendPoint } from "@/components/dashboard/admin/admin-dashboard-types";
import {
  buildStockbitSeries,
  METRIC_META,
  TIMEFRAME_OPTIONS,
  type StockbitChartStyle,
  type StockbitMetricKey,
  type StockbitTimeframeKey,
  type StockbitValueMode,
} from "@/components/dashboard/admin/stockbit-chart-utils";

const SVG_W = 1000;
const SVG_H = 290;
const PAD_X = 18;
const PAD_TOP = 18;
const PAD_BOTTOM = 12;

export function AdminTrendChartCard({
  points,
  platformStartDateKey,
}: {
  points: AdminDailyTrendPoint[];
  platformStartDateKey: string;
}) {
  const [metric, setMetric] = useState<StockbitMetricKey>("REVENUE");
  const [timeframe, setTimeframe] = useState<StockbitTimeframeKey>("1B");
  const [chartStyle, setChartStyle] = useState<StockbitChartStyle>("AREA");
  const [valueMode, setValueMode] = useState<StockbitValueMode>("PERIOD");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const plotRef = useRef<HTMLDivElement>(null);
  const meta = METRIC_META[metric];

  const series = useMemo(
    () =>
      buildStockbitSeries({
        dailyRecords: points,
        platformStartDateKey,
        metric,
        timeframe,
        valueMode,
      }),
    [points, platformStartDateKey, metric, timeframe, valueMode],
  );

  // Hitung statistik ringkas dari seri periode berjalan
  const stats = useMemo(() => {
    const rawPeriodSeries =
      valueMode === "PERIOD"
        ? series
        : buildStockbitSeries({
            dailyRecords: points,
            platformStartDateKey,
            metric,
            timeframe,
            valueMode: "PERIOD",
          });

    const totalPeriodValue = rawPeriodSeries.reduce((a, b) => a + b.value, 0);
    const totalSubCount = rawPeriodSeries.reduce((a, b) => a + b.subCount, 0);
    const avgPeriodValue =
      rawPeriodSeries.length > 0
        ? Math.round(totalPeriodValue / rawPeriodSeries.length)
        : 0;

    let peakBucket = rawPeriodSeries[0] ?? null;
    for (const b of rawPeriodSeries) {
      if (!peakBucket || b.value > peakBucket.value) {
        peakBucket = b;
      }
    }

    const maxPlotVal = Math.max(1, ...series.map((s) => s.value));

    // Hitung perubahan titik akhir dibanding titik awal periode
    const firstVal = series[0]?.value ?? 0;
    const lastVal = series[series.length - 1]?.value ?? 0;
    const deltaVal = lastVal - firstVal;
    const deltaPct =
      firstVal > 0 ? Math.round((deltaVal / firstVal) * 1000) / 10 : null;

    return {
      totalPeriodValue,
      totalSubCount,
      avgPeriodValue,
      peakBucket,
      maxPlotVal,
      deltaVal,
      deltaPct,
    };
  }, [series, points, platformStartDateKey, metric, timeframe, valueMode]);

  const activePoint =
    hoverIdx !== null && series[hoverIdx] ? series[hoverIdx] : null;

  // Hitung koordinat SVG untuk seluruh titik data
  const coords = useMemo(() => {
    const n = series.length;
    const usableW = SVG_W - PAD_X * 2;
    const usableH = SVG_H - PAD_TOP - PAD_BOTTOM;

    return series.map((pt, idx) => {
      const x = n <= 1 ? SVG_W / 2 : PAD_X + (idx / (n - 1)) * usableW;
      const ratio = pt.value / stats.maxPlotVal;
      const y = PAD_TOP + usableH - ratio * usableH;
      return { x, y, pt };
    });
  }, [series, stats.maxPlotVal]);

  const linePath = useMemo(() => {
    if (coords.length === 0) return "";
    return coords
      .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(2)} ${c.y.toFixed(2)}`)
      .join(" ");
  }, [coords]);

  const areaPath = useMemo(() => {
    if (coords.length === 0) return "";
    const baselineY = SVG_H - PAD_BOTTOM;
    const first = coords[0];
    const last = coords[coords.length - 1];
    return `${linePath} L ${last.x.toFixed(2)} ${baselineY} L ${first.x.toFixed(2)} ${baselineY} Z`;
  }, [coords, linePath]);

  function snapIndexFromClientX(clientX: number) {
    const el = plotRef.current;
    if (!el || series.length === 0) return;
    const rect = el.getBoundingClientRect();
    const relX = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const ratio = rect.width > 0 ? relX / rect.width : 0;
    const idx = Math.round(ratio * (series.length - 1));
    setHoverIdx(Math.max(0, Math.min(series.length - 1, idx)));
  }

  function handleMouseMove(e: MouseEvent<HTMLDivElement>) {
    snapIndexFromClientX(e.clientX);
  }

  function handleTouchMove(e: TouchEvent<HTMLDivElement>) {
    if (e.touches[0]) {
      snapIndexFromClientX(e.touches[0].clientX);
    }
  }

  const activeCoord =
    hoverIdx !== null && coords[hoverIdx] ? coords[hoverIdx] : null;

  // Nilai utama yang tampil besar ala header Stockbit:
  // Saat kursor diarahkan -> tampilkan nilai titik tersebut; saat diam -> tampilkan total periode
  const headlineValue = activePoint
    ? meta.formatValue(activePoint.value)
    : meta.formatValue(stats.totalPeriodValue);

  const headlineSubtitle = activePoint
    ? `${activePoint.labelFull} • ${activePoint.subCount} ${meta.subUnit}${valueMode === "CUMULATIVE" ? " (Akumulasi s/d titik ini)" : ""}`
    : `Total periode ${TIMEFRAME_OPTIONS.find((t) => t.key === timeframe)?.title ?? timeframe} • ${stats.totalSubCount} ${meta.subUnit}`;

  // Label X-Axis merata maks 6 label agar tidak tumpang tindih
  const xLabels = useMemo(() => {
    if (series.length <= 1) {
      return series.map((s, idx) => ({ idx, label: s.labelShort }));
    }
    const desired = Math.min(6, series.length);
    const result: { idx: number; label: string }[] = [];
    for (let i = 0; i < desired; i += 1) {
      const idx = Math.round((i / (desired - 1)) * (series.length - 1));
      if (!result.some((r) => r.idx === idx)) {
        result.push({ idx, label: series[idx].labelShort });
      }
    }
    return result;
  }, [series]);

  return (
    <section
      aria-label="Analitik Pertumbuhan Platform ala Stockbit"
      className="min-w-0 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6"
    >
      {/* ==================== BARIS 1: 4 METRIK UTAMA + PENGUBAH TIPE & AKUMULASI ==================== */}
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 2xl:flex-row 2xl:items-center 2xl:justify-between">
        {/* 4 Tombol Metrik Utama */}
        <div
          role="tablist"
          aria-label="Pilih metrik grafik"
          className="flex flex-wrap items-center gap-1.5"
        >
          {(["REVENUE", "USERS", "PRO", "TRYOUT"] as StockbitMetricKey[]).map(
            (key) => {
              const item = METRIC_META[key];
              const active = metric === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setMetric(key);
                    setHoverIdx(null);
                  }}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                    active
                      ? "bg-[#072c4d] text-white shadow-2xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: item.colorHex === "#072c4d" && active ? "#F3D77D" : item.colorHex }}
                  />
                  <span>{item.label}</span>
                </button>
              );
            },
          )}
        </div>

        {/* Kontrol Mode Nilai (Per Periode vs Akumulasi) + Tipe Grafik (Garis/Area vs Batang) */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Mode penghitungan nilai"
            className="inline-flex rounded-xl bg-slate-100 p-1"
          >
            <button
              type="button"
              onClick={() => setValueMode("PERIOD")}
              className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                valueMode === "PERIOD"
                  ? "bg-white text-[#072c4d] shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Per Periode
            </button>
            <button
              type="button"
              onClick={() => setValueMode("CUMULATIVE")}
              className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                valueMode === "CUMULATIVE"
                  ? "bg-white text-[#072c4d] shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Akumulasi
            </button>
          </div>

          <div
            role="group"
            aria-label="Tipe tampilan grafik"
            className="inline-flex rounded-xl bg-slate-100 p-1"
          >
            <button
              type="button"
              onClick={() => setChartStyle("AREA")}
              title="Grafik Garis / Area"
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                chartStyle === "AREA"
                  ? "bg-[#072c4d] text-white shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                aria-hidden="true"
              >
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
              <span>Garis</span>
            </button>

            <button
              type="button"
              onClick={() => setChartStyle("BAR")}
              title="Grafik Batang"
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                chartStyle === "BAR"
                  ? "bg-[#072c4d] text-white shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.3"
                aria-hidden="true"
              >
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
              <span>Batang</span>
            </button>
          </div>
        </div>
      </div>

      {/* ==================== BARIS 2: HEADER ANGKA BESAR DINAMIS + TOMBOL TIMEFRAME STOCKBIT ==================== */}
      <div className="mt-4 flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
              {headlineValue}
            </span>

            {stats.deltaPct !== null && (
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                  stats.deltaVal >= 0
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-red-50 text-red-700"
                }`}
              >
                {stats.deltaVal >= 0 ? `+${stats.deltaPct}%` : `${stats.deltaPct}%`}
              </span>
            )}

            {valueMode === "CUMULATIVE" && (
              <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-extrabold text-[#072c4d]">
                KURVA AKUMULASI
              </span>
            )}
          </div>

          <p className="mt-1 text-xs font-semibold text-slate-500">
            {headlineSubtitle}
          </p>
        </div>

        {/* 6 Tombol Timeframe ala Stockbit: 7H | 1B | 3B | YTD | 1T | ALL */}
        <div
          role="tablist"
          aria-label="Rentang waktu grafik"
          className="inline-flex shrink-0 flex-wrap items-center gap-1 rounded-2xl border border-slate-200/80 bg-slate-50 p-1"
        >
          {TIMEFRAME_OPTIONS.map((tf) => {
            const active = timeframe === tf.key;
            return (
              <button
                key={tf.key}
                type="button"
                role="tab"
                title={tf.title}
                aria-selected={active}
                onClick={() => {
                  setTimeframe(tf.key);
                  setHoverIdx(null);
                }}
                className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-black transition ${
                  active
                    ? "bg-[linear-gradient(135deg,#F3D77D_0%,#D7AE46_55%,#B88928_100%)] text-[#04182b] shadow-2xs"
                    : "text-slate-600 hover:bg-white hover:text-[#072c4d]"
                }`}
              >
                {tf.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ==================== BARIS 3: KANVAS GRAFIK INTERAKTIF ==================== */}
      <div className="mt-5 flex gap-3 sm:gap-4">
        {/* Sumbu Y (Nilai Puncak, Tengah, & 0) */}
        <div className="hidden h-[240px] shrink-0 flex-col justify-between py-2 text-right text-[11px] font-bold text-slate-400 sm:flex sm:h-[265px]">
          <span>{meta.formatAxis(stats.maxPlotVal)}</span>
          <span>{meta.formatAxis(Math.round(stats.maxPlotVal / 2))}</span>
          <span>0</span>
        </div>

        {/* Plot Interaktif + Crosshair */}
        <div className="min-w-0 flex-1">
          <div
            ref={plotRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setHoverIdx(null)}
            onTouchMove={handleTouchMove}
            onTouchEnd={() => setHoverIdx(null)}
            className="relative h-[240px] w-full cursor-crosshair select-none rounded-2xl border border-slate-100 bg-gradient-to-b from-slate-50/50 to-white sm:h-[265px]"
          >
            {/* Floating Tooltip Mengikuti Crosshair */}
            {activeCoord && (
              <div
                style={{
                  left: `${Math.min(82, Math.max(18, (activeCoord.x / SVG_W) * 100))}%`,
                }}
                className="pointer-events-none absolute top-3 z-20 -translate-x-1/2 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-[11px] shadow-md backdrop-blur-xs"
              >
                <p className="font-bold whitespace-nowrap text-slate-500">
                  {activeCoord.pt.labelFull}
                </p>
                <p className="mt-0.5 font-black whitespace-nowrap text-[#072c4d]">
                  {meta.formatValue(activeCoord.pt.value)}
                </p>
              </div>
            )}

            <svg
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              preserveAspectRatio="none"
              className="h-full w-full overflow-visible"
              role="img"
              aria-label={`Grafik ${meta.label} (${timeframe})`}
            >
              <defs>
                <linearGradient id="stockbitAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={meta.colorHex} stopOpacity="0.28" />
                  <stop offset="100%" stopColor={meta.colorHex} stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Garis Grid Horizontal */}
              {[0.25, 0.5, 0.75, 1].map((step) => {
                const gy =
                  PAD_TOP + (SVG_H - PAD_TOP - PAD_BOTTOM) * (1 - step);
                return (
                  <line
                    key={step}
                    x1={PAD_X}
                    y1={gy}
                    x2={SVG_W - PAD_X}
                    y2={gy}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                );
              })}

              {/* Garis Dasar Sumbu X */}
              <line
                x1={PAD_X}
                y1={SVG_H - PAD_BOTTOM}
                x2={SVG_W - PAD_X}
                y2={SVG_H - PAD_BOTTOM}
                stroke="#cbd5e1"
                strokeWidth="1.2"
              />

              {/* Mode 1: AREA / LINE CHART HALUS ALA STOCKBIT */}
              {chartStyle === "AREA" && coords.length > 0 && (
                <>
                  <path d={areaPath} fill="url(#stockbitAreaGrad)" />
                  <path
                    d={linePath}
                    fill="none"
                    stroke={meta.colorHex}
                    strokeWidth="2.6"
                    vectorEffect="non-scaling-stroke"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                </>
              )}

              {/* Mode 2: BAR CHART */}
              {chartStyle === "BAR" &&
                coords.length > 0 &&
                coords.map((c, idx) => {
                  const baselineY = SVG_H - PAD_BOTTOM;
                  const slotWidth = (SVG_W - PAD_X * 2) / Math.max(1, coords.length);
                  const barW = Math.max(6, Math.min(34, slotWidth * 0.64));
                  const barH = Math.max(c.pt.value > 0 ? 6 : 2, baselineY - c.y);
                  const isFocused = hoverIdx === idx;

                  return (
                    <rect
                      key={c.pt.key}
                      x={c.x - barW / 2}
                      y={baselineY - barH}
                      width={barW}
                      height={barH}
                      rx={3}
                      fill={
                        isFocused
                          ? "#D7AE46"
                          : c.pt.value > 0
                            ? meta.colorHex
                            : "#cbd5e1"
                      }
                      opacity={c.pt.value > 0 || isFocused ? 0.95 : 0.45}
                    />
                  );
                })}

              {/* Garis Crosshair Vertikal & Horizontal Saat Kursor Menyentuh Grafik */}
              {activeCoord && (
                <>
                  <line
                    x1={activeCoord.x}
                    y1={PAD_TOP}
                    x2={activeCoord.x}
                    y2={SVG_H - PAD_BOTTOM}
                    stroke="#64748b"
                    strokeWidth="1.2"
                    vectorEffect="non-scaling-stroke"
                    strokeDasharray="4 3"
                  />
                  <line
                    x1={PAD_X}
                    y1={activeCoord.y}
                    x2={SVG_W - PAD_X}
                    y2={activeCoord.y}
                    stroke="#94a3b8"
                    strokeWidth="1"
                    vectorEffect="non-scaling-stroke"
                    strokeDasharray="3 3"
                  />
                </>
              )}
            </svg>

            {/* Titik Lingkaran Sempurna (HTML Overlay agar Tidak Pernah Tergencet Aspect Ratio) */}
            {chartStyle === "AREA" &&
              coords.map((c, idx) => {
                const isFocused = hoverIdx === idx;
                if (c.pt.value === 0 && !isFocused && coords.length > 14) {
                  return null;
                }
                return (
                  <span
                    key={c.pt.key}
                    aria-hidden="true"
                    style={{
                      left: `${(c.x / SVG_W) * 100}%`,
                      top: `${(c.y / SVG_H) * 100}%`,
                      backgroundColor: isFocused ? "#D7AE46" : meta.colorHex,
                    }}
                    className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white transition-transform ${
                      isFocused
                        ? "z-20 h-3.5 w-3.5 scale-110 shadow-sm ring-2 ring-[#D7AE46]/35"
                        : "z-10 h-2.5 w-2.5"
                    }`}
                  />
                );
              })}
          </div>

          {/* Label Sumbu X Waktu */}
          {xLabels.length > 0 && (
            <div className="mt-2.5 flex items-center justify-between px-1 text-[11px] font-bold text-slate-400">
              {xLabels.map((lbl, idx) => (
                <span
                  key={`${lbl.idx}-${lbl.label}`}
                  className={
                    idx === xLabels.length - 1 ? "text-[#072c4d]" : ""
                  }
                >
                  {lbl.label}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ==================== BARIS 4: RINGKASAN STATISTIK PERIODE TERPILIH ==================== */}
      <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-3">
        <div className="rounded-2xl bg-slate-50 px-4 py-3">
          <p className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
            Total Periode ({timeframe})
          </p>
          <p className="mt-0.5 text-sm font-black text-slate-900">
            {meta.formatValue(stats.totalPeriodValue)}
          </p>
        </div>

        <div className="rounded-2xl bg-slate-50 px-4 py-3">
          <p className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
            Rata-Rata per Titik ({series.length} titik)
          </p>
          <p className="mt-0.5 text-sm font-black text-slate-900">
            {meta.formatValue(stats.avgPeriodValue)}
          </p>
        </div>

        <div className="rounded-2xl bg-slate-50 px-4 py-3">
          <p className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
            Puncak Tertinggi
          </p>
          <p className="mt-0.5 truncate text-sm font-black text-[#9A701C]">
            {stats.peakBucket
              ? `${meta.formatValue(stats.peakBucket.value)} (${stats.peakBucket.labelShort})`
              : "-"}
          </p>
        </div>
      </div>
    </section>
  );
}
