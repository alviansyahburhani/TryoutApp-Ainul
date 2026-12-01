import {
  formatCompactRupiah,
  formatExactRupiah,
  type AdminDailyTrendPoint,
} from "@/components/dashboard/admin/admin-dashboard-types";

export type StockbitMetricKey = "REVENUE" | "USERS" | "PRO" | "TRYOUT";
export type StockbitTimeframeKey = "7H" | "1B" | "3B" | "YTD" | "1T" | "ALL";
export type StockbitChartStyle = "AREA" | "BAR";
export type StockbitValueMode = "PERIOD" | "CUMULATIVE";

export type ChartBucketPoint = {
  key: string;
  labelShort: string;
  labelFull: string;
  value: number;
  subCount: number; // jumlah order / jumlah event pendukung
};

export const METRIC_META: Record<
  StockbitMetricKey,
  {
    label: string;
    shortLabel: string;
    colorHex: string;
    accentHex: string;
    subUnit: string;
    formatValue: (v: number) => string;
    formatAxis: (v: number) => string;
  }
> = {
  REVENUE: {
    label: "Pendapatan",
    shortLabel: "Pendapatan",
    colorHex: "#072c4d",
    accentHex: "#0c4f82",
    subUnit: "transaksi lunas",
    formatValue: (v) => formatExactRupiah(v),
    formatAxis: (v) => formatCompactRupiah(v),
  },
  USERS: {
    label: "Pendaftar Baru",
    shortLabel: "Pendaftar",
    colorHex: "#f04e18",
    accentHex: "#fb7141",
    subUnit: "peserta baru",
    formatValue: (v) => `${v.toLocaleString("id-ID")} Peserta`,
    formatAxis: (v) => `${v}`,
  },
  PRO: {
    label: "Aktivasi Pro",
    shortLabel: "Aktivasi Pro",
    colorHex: "#059669",
    accentHex: "#10b981",
    subUnit: "paket aktif",
    formatValue: (v) => `${v.toLocaleString("id-ID")} Paket Pro`,
    formatAxis: (v) => `${v}`,
  },
  TRYOUT: {
    label: "Pengerjaan Tryout",
    shortLabel: "Tryout CAT",
    colorHex: "#1166a8",
    accentHex: "#38bdf8",
    subUnit: "ujian selesai",
    formatValue: (v) => `${v.toLocaleString("id-ID")} Selesai`,
    formatAxis: (v) => `${v}`,
  },
};

export const TIMEFRAME_OPTIONS: {
  key: StockbitTimeframeKey;
  label: string;
  title: string;
}[] = [
  { key: "7H", label: "7H", title: "7 Hari Terakhir" },
  { key: "1B", label: "1B", title: "1 Bulan (30 Hari)" },
  { key: "3B", label: "3B", title: "3 Bulan (90 Hari)" },
  { key: "YTD", label: "YTD", title: "Awal Tahun s/d Hari Ini" },
  { key: "1T", label: "1T", title: "1 Tahun (12 Bulan)" },
  { key: "ALL", label: "ALL", title: "Sepanjang Waktu" },
];

function parseDateKeyLocal(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function toDayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function toMonthKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function extractMetricVal(
  pt: AdminDailyTrendPoint,
  metric: StockbitMetricKey,
): { value: number; subCount: number } {
  switch (metric) {
    case "REVENUE":
      return { value: pt.revenue, subCount: pt.paidOrdersCount };
    case "USERS":
      return { value: pt.newUsersCount, subCount: pt.newUsersCount };
    case "PRO":
      return { value: pt.newProCount, subCount: pt.newProCount };
    case "TRYOUT":
      return { value: pt.tryoutAttemptsCount, subCount: pt.tryoutAttemptsCount };
  }
}

export function buildStockbitSeries(params: {
  dailyRecords: AdminDailyTrendPoint[];
  platformStartDateKey: string;
  metric: StockbitMetricKey;
  timeframe: StockbitTimeframeKey;
  valueMode: StockbitValueMode;
}): ChartBucketPoint[] {
  const recordMap = new Map<string, AdminDailyTrendPoint>();
  for (const r of params.dailyRecords) {
    recordMap.set(r.dateKey, r);
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const rawBuckets: ChartBucketPoint[] = [];

  if (params.timeframe === "7H" || params.timeframe === "1B") {
    const daysCount = params.timeframe === "7H" ? 7 : 30;
    for (let offset = daysCount - 1; offset >= 0; offset -= 1) {
      const d = new Date(today.getTime() - offset * 86_400_000);
      const dk = toDayKey(d);
      const rec = recordMap.get(dk);
      const extracted = rec
        ? extractMetricVal(rec, params.metric)
        : { value: 0, subCount: 0 };

      rawBuckets.push({
        key: dk,
        labelShort: d.toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "short",
        }),
        labelFull: d.toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "long",
          year: "numeric",
        }),
        value: extracted.value,
        subCount: extracted.subCount,
      });
    }
  } else if (params.timeframe === "3B") {
    // 90 hari dikelompokkan rapi per minggu (13 titik)
    const totalDays = 91;
    const start = new Date(today.getTime() - (totalDays - 1) * 86_400_000);
    for (let w = 0; w < 13; w += 1) {
      const wStart = new Date(start.getTime() + w * 7 * 86_400_000);
      const wEnd = new Date(
        Math.min(today.getTime(), wStart.getTime() + 6 * 86_400_000),
      );
      let sumVal = 0;
      let sumSub = 0;

      for (let step = 0; step < 7; step += 1) {
        const cur = new Date(wStart.getTime() + step * 86_400_000);
        if (cur > today) break;
        const rec = recordMap.get(toDayKey(cur));
        if (rec) {
          const ext = extractMetricVal(rec, params.metric);
          sumVal += ext.value;
          sumSub += ext.subCount;
        }
      }

      const startShort = wStart.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
      });
      const endShort = wEnd.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
      });

      rawBuckets.push({
        key: `${toDayKey(wStart)}_${toDayKey(wEnd)}`,
        labelShort: startShort,
        labelFull: `${startShort} – ${endShort} ${wEnd.getFullYear()}`,
        value: sumVal,
        subCount: sumSub,
      });
    }
  } else {
    // YTD, 1T, ALL -> agregasi bulanan yang rapi
    let startMonthDate: Date;
    if (params.timeframe === "YTD") {
      startMonthDate = new Date(today.getFullYear(), 0, 1);
    } else if (params.timeframe === "1T") {
      startMonthDate = new Date(today.getFullYear(), today.getMonth() - 11, 1);
    } else {
      const earliest = parseDateKeyLocal(params.platformStartDateKey);
      const earliestMonth = new Date(
        earliest.getFullYear(),
        earliest.getMonth(),
        1,
      );
      const minSixMonths = new Date(
        today.getFullYear(),
        today.getMonth() - 5,
        1,
      );
      startMonthDate =
        earliestMonth < minSixMonths ? earliestMonth : minSixMonths;
    }

    const monthlyAgg = new Map<string, { value: number; subCount: number }>();
    for (const r of params.dailyRecords) {
      const d = parseDateKeyLocal(r.dateKey);
      if (d < startMonthDate || d > today) continue;
      const mk = toMonthKey(d);
      const prev = monthlyAgg.get(mk) ?? { value: 0, subCount: 0 };
      const ext = extractMetricVal(r, params.metric);
      monthlyAgg.set(mk, {
        value: prev.value + ext.value,
        subCount: prev.subCount + ext.subCount,
      });
    }

    const cursor = new Date(
      startMonthDate.getFullYear(),
      startMonthDate.getMonth(),
      1,
    );
    const endMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    while (cursor <= endMonth) {
      const mk = toMonthKey(cursor);
      const agg = monthlyAgg.get(mk) ?? { value: 0, subCount: 0 };
      const labelShort = cursor.toLocaleDateString("id-ID", {
        month: "short",
        ...(params.timeframe === "ALL" ? { year: "2-digit" } : {}),
      });
      const labelFull = cursor.toLocaleDateString("id-ID", {
        month: "long",
        year: "numeric",
      });

      rawBuckets.push({
        key: mk,
        labelShort,
        labelFull,
        value: agg.value,
        subCount: agg.subCount,
      });

      cursor.setMonth(cursor.getMonth() + 1);
    }
  }

  if (params.valueMode === "CUMULATIVE") {
    let runningVal = 0;
    let runningSub = 0;
    return rawBuckets.map((b) => {
      runningVal += b.value;
      runningSub += b.subCount;
      return {
        ...b,
        value: runningVal,
        subCount: runningSub,
      };
    });
  }

  return rawBuckets;
}
