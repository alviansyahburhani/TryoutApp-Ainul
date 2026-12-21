import { redirect } from "next/navigation";
import { auth } from "@/auth";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { next } = await searchParams;
  const rawNext = (next ?? "").trim();
  const safeNext =
    rawNext.startsWith("/") && !rawNext.startsWith("//") && !rawNext.startsWith("/\\")
      ? rawNext
      : "/dashboard";

  // Halaman onboarding terpisah digantikan oleh Pop-Up Data Diri langsung di Dashboard
  redirect(safeNext);
}
