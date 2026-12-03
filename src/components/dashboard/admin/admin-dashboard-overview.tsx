import { DashboardHeroBanner } from "@/components/dashboard/hero-banner";
import type { AdminDashboardFullData } from "@/components/dashboard/admin/admin-dashboard-types";
import { AdminActionQueue } from "@/components/dashboard/admin/admin-action-queue";
import { AdminKpiCards } from "@/components/dashboard/admin/admin-kpi-cards";
import { AdminTrendChartCard } from "@/components/dashboard/admin/admin-trend-chart-card";
import { AdminExpiringSubsCard } from "@/components/dashboard/admin/admin-expiring-subs-card";
import { AdminContentPerformance } from "@/components/dashboard/admin/admin-content-performance";
import { AdminRecentActivity } from "@/components/dashboard/admin/admin-recent-activity";
import { AdminLandingManageCard } from "@/components/dashboard/admin/admin-landing-manage-card";

export function AdminDashboardOverview({
  data,
}: {
  data: AdminDashboardFullData;
}) {
  return (
    <div className="min-w-0 space-y-6">
      {/* Hero Banner Penuh dengan Kontrol Kelola Banner yang Jelas */}
      <DashboardHeroBanner slides={data.bannerSlides} isAdmin />

      {/* 1. Daftar Tugas yang Menunggu (Paling Atas Setelah Banner) */}
      <AdminActionQueue data={data.actionQueue} />

      {/* 2. Empat Angka Utama Bisnis */}
      <AdminKpiCards kpi={data.kpi} />

      {/* Grid Utama 12 Kolom: Kiri (Grafik Stockbit + Performa Konten) | Kanan (Langganan Habis <= 7 Hari + Aktivitas Terbaru) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-6 lg:col-span-8">
          {/* 3. Grafik Analitik ala Stockbit */}
          <AdminTrendChartCard
            points={data.dailyTrends}
            platformStartDateKey={data.platformStartDateKey}
          />

          {/* 5. Performa Konten & Pengingat Draft */}
          <AdminContentPerformance
            topTryouts={data.topTryouts}
            topModules={data.topModules}
            draftContents={data.draftContents}
          />
        </div>

        <div className="min-w-0 space-y-6 lg:col-span-4">
          {/* Kelola Hero & Notifikasi Landing Page */}
          <AdminLandingManageCard config={data.landingConfig} />

          {/* 4. Langganan yang Habis dalam 7 Hari */}
          <AdminExpiringSubsCard items={data.expiringSubscriptions} />

          {/* 6. Aktivitas Terbaru Platform */}
          <AdminRecentActivity items={data.recentActivities} />
        </div>
      </div>
    </div>
  );
}
