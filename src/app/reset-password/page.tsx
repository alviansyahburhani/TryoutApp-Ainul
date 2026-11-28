import { AuthShell } from "@/components/auth-shell";
import { ResetPasswordForm } from "@/components/reset-password-form";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; token?: string }>;
}) {
  const { email = "", token = "" } = await searchParams;

  return (
    <AuthShell headline="ATUR PASSWORD BARU">
      <ResetPasswordForm email={email} token={token} />
    </AuthShell>
  );
}
