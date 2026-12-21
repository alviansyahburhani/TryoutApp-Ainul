import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "@/components/register-form";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; callbackUrl?: string }>;
}) {
  const { next, callbackUrl } = await searchParams;
  const rawTarget = (next || callbackUrl || "").trim();
  const safeTarget =
    rawTarget.startsWith("/") && !rawTarget.startsWith("//")
      ? rawTarget
      : "/dashboard";

  return (
    <AuthShell
      headline="MULAI PERJALANANMU"
      description="Daftar akun gratis untuk mencoba bab awal modul dan latihan tryout."
    >
      <RegisterForm nextPath={safeTarget} />
    </AuthShell>
  );
}
