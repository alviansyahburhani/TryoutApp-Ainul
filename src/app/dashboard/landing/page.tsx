import type { Metadata } from "next";
import { requireAdminUser } from "@/lib/auth-guard";
import { getLandingHeroConfig } from "@/app/actions/landing-actions";
import { AdminLandingPageClient } from "@/components/dashboard/admin/admin-landing-page-client";

export const metadata: Metadata = {
  title: "Kelola Landing Page | Admin Dashboard",
  description:
    "Atur gambar Hero section dan teks bilah notifikasi atas pada halaman depan publik.",
};

export const dynamic = "force-dynamic";

export default async function AdminLandingPage() {
  await requireAdminUser();
  const initialConfig = await getLandingHeroConfig();

  return <AdminLandingPageClient initialConfig={initialConfig} />;
}
