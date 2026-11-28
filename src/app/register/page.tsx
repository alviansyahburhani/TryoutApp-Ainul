import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "@/components/register-form";

export default function RegisterPage() {
  return (
    <AuthShell
      headline="MULAI PERJALANANMU"
      description="Daftar akun gratis untuk mencoba bab awal modul dan latihan tryout."
    >
      <RegisterForm />
    </AuthShell>
  );
}
