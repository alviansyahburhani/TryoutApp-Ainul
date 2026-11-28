import { AuthShell } from "@/components/auth-shell";
import { ForgotPasswordForm } from "@/components/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      headline="PEMULIHAN AKUN AMAN"
      description="Token pemulihan di-hash dengan SHA-256 dan hanya berlaku selama 15 menit untuk menjaga keamanan akunmu."
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
