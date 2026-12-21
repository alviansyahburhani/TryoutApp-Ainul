import { redirect } from "next/navigation";
import { auth } from "@/auth";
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
  searchParams: Promise<{
    error?: string;
    callbackUrl?: string;
    next?: string;
  }>;
}) {
  const { error, callbackUrl, next } = await searchParams;
  const rawTarget = callbackUrl || next;
  const redirectTo =
    rawTarget &&
    rawTarget.startsWith("/") &&
    !rawTarget.startsWith("//") &&
    !rawTarget.startsWith("/\\")
      ? rawTarget
      : "/dashboard";

  const session = await auth();
  if (session?.user?.id && !error) {
    redirect(redirectTo);
  }

  const urlError = error
    ? (ERROR_MESSAGES[error] ?? ERROR_MESSAGES.default)
    : undefined;

  return (
    <AuthShell>
      <LoginForm callbackUrl={redirectTo} urlError={urlError} />
    </AuthShell>
  );
}
