import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/login-form";

const ERROR_MESSAGES: Record<string, string> = {
  RateLimited: "Terlalu banyak percobaan login. Silakan coba lagi dalam 1 menit.",
  AccessDenied: "Akun kamu tidak diizinkan masuk atau sedang dikunci.",
  OAuthAccountNotLinked:
    "Email ini sudah terdaftar. Silakan masuk dengan metode login yang sesuai.",
  default: "Login gagal, silakan coba lagi.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  const { error, callbackUrl } = await searchParams;
  const redirectTo =
    callbackUrl &&
    callbackUrl.startsWith("/") &&
    !callbackUrl.startsWith("//") &&
    !callbackUrl.startsWith("/\\")
      ? callbackUrl
      : "/dashboard";
  const urlError = error
    ? (ERROR_MESSAGES[error] ?? ERROR_MESSAGES.default)
    : undefined;

  return (
    <AuthShell>
      <LoginForm callbackUrl={redirectTo} urlError={urlError} />
    </AuthShell>
  );
}
