import type { Metadata } from "next";
import { requireAdminUser } from "@/lib/auth-guard";
import { getLandingGalleryConfig } from "@/app/actions/landing-actions";
import { AdminGalleryClient } from "@/components/dashboard/admin/admin-gallery-client";

export const metadata: Metadata = {
  title: "Kelola Galeri | Admin Dashboard",
  description:
    "Unggah dan atur foto dokumentasi kegiatan offline pada section Galeri ABDI Institute.",
};

export const dynamic = "force-dynamic";

export default async function AdminGalleryPage() {
  await requireAdminUser();
  const initialConfig = await getLandingGalleryConfig();

  return <AdminGalleryClient initialConfig={initialConfig} />;
}
