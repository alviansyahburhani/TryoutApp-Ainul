import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AuthShell } from "@/components/auth-shell";
import { OnboardingForm } from "@/components/onboarding-form";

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
    rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/dashboard";

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      gender: true,
      whatsapp: true,
      domicile: true,
      institution: true,
      profileCompletedAt: true,
    },
  });

  if (!dbUser) redirect("/login");

  // Jika profil sudah pernah dilengkapi, langsung arahkan ke tujuan (mis. /dashboard/billing?claim=...)
  if (dbUser.profileCompletedAt) {
    redirect(safeNext);
  }

  const whatsappLocal = dbUser.whatsapp?.startsWith("62")
    ? dbUser.whatsapp.slice(2)
    : (dbUser.whatsapp ?? "");

  return (
    <AuthShell
      headline="SATU LANGKAH LAGI"
      description="Lengkapi profil akun pribadimu agar sertifikat nilai tryout, peringkat, dan konfirmasi akses premium tercatat dengan akurat."
    >
      <OnboardingForm
        mode="onboarding"
        nextPath={safeNext}
        initialData={{
          name: dbUser.name ?? "",
          email: dbUser.email,
          gender: dbUser.gender ?? "",
          whatsappLocal,
          domicile: dbUser.domicile ?? "",
          institution: dbUser.institution ?? "",
        }}
      />
    </AuthShell>
  );
}
