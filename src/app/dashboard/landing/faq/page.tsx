import type { Metadata } from "next";
import { requireAdminUser } from "@/lib/auth-guard";
import { getLandingFaqConfig } from "@/app/actions/landing-actions";
import { AdminFaqClient } from "@/components/dashboard/admin/admin-faq-client";

export const metadata: Metadata = {
  title: "Kelola FAQ | Admin Dashboard",
  description:
    "Atur daftar pertanyaan umum (FAQ) yang tampil di halaman depan publik.",
};

export const dynamic = "force-dynamic";

export default async function AdminFaqPage() {
  await requireAdminUser();
  const initialConfig = await getLandingFaqConfig();

  return <AdminFaqClient initialConfig={initialConfig} />;
}
