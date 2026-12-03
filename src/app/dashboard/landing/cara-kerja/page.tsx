import type { Metadata } from "next";
import { requireAdminUser } from "@/lib/auth-guard";
import { getLandingHowItWorksConfig } from "@/app/actions/landing-actions";
import { AdminHowItWorksClient } from "@/components/dashboard/admin/admin-how-it-works-client";

export const metadata: Metadata = {
  title: "Kelola Cara Kerja | Admin Dashboard",
  description:
    "Atur daftar langkah panduan pengguna baru (Cara Kerja) beserta gambar masing-masing step di Landing Page.",
};

export const dynamic = "force-dynamic";

export default async function AdminHowItWorksPage() {
  await requireAdminUser();
  const initialConfig = await getLandingHowItWorksConfig();

  return <AdminHowItWorksClient initialConfig={initialConfig} />;
}
