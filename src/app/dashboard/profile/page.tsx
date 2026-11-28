import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { OnboardingForm } from "@/components/onboarding-form";
import { ChangePasswordForm } from "@/components/change-password-form";
import { revokeAllSessionsAction } from "@/app/actions/auth-actions";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      gender: true,
      whatsapp: true,
      domicile: true,
      institution: true,
      passwordHash: true,
    },
  });

  if (!dbUser) redirect("/login");

  const whatsappLocal = dbUser.whatsapp?.startsWith("62")
    ? dbUser.whatsapp.slice(2)
    : (dbUser.whatsapp ?? "");

  return (
    <div className="mx-auto max-w-2xl space-y-8 py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Profil &amp; Keamanan Akun
          </h1>
          <p className="text-xs text-slate-600">
            Kelola informasi pribadi dan keamanan sesi login akun kamu
          </p>
        </div>
        <span className="rounded-full bg-slate-200/70 px-3 py-1 text-xs font-semibold text-slate-700">
          {dbUser.email}
        </span>
      </div>

      {/* Section 1: Data Diri & WhatsApp */}
      <section
        aria-label="Informasi profil pribadi"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <OnboardingForm
          mode="edit"
          initialData={{
            name: dbUser.name ?? "",
            email: dbUser.email,
            gender: dbUser.gender ?? "",
            whatsappLocal,
            domicile: dbUser.domicile ?? "",
            institution: dbUser.institution ?? "",
          }}
        />
      </section>

      {/* Section 2: Keamanan & Ubah / Buat Kata Sandi */}
      <section
        aria-label="Pengaturan keamanan kata sandi"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <ChangePasswordForm hasPassword={Boolean(dbUser.passwordHash)} />
      </section>

      {/* Section 3: Manajemen Sesi Perangkat (Revoke All Tokens) */}
      <section
        aria-label="Manajemen sesi perangkat"
        className="rounded-2xl border border-red-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Sesi Perangkat Aktif
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Jika kamu pernah login di komputer umum atau merasa akunmu diakses perangkat lain, gunakan tombol ini untuk menghanguskan semua token login di seluruh perangkat sekaligus.
            </p>
          </div>
          <form action={revokeAllSessionsAction} className="shrink-0">
            <button
              type="submit"
              className="h-11 cursor-pointer rounded-xl border border-red-300 bg-red-50 px-4 text-xs font-bold text-red-700 transition hover:bg-red-100"
            >
              Keluar dari Semua Perangkat
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
