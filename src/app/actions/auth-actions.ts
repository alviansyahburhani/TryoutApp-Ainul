"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { z } from "zod";
import { auth, signIn, signOut, ADMIN_EMAILS } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  generateSecureToken,
  hashToken,
} from "@/lib/password";
import {
  isEmailConfigured,
  MailDeliveryError,
  resolveAppBaseUrl,
  sendPasswordResetEmail,
} from "@/lib/mailer";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

export type FieldErrors = {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
};

export type ActionState = {
  error?: string; // hanya untuk error global (mis. rate limit / jaringan)
  fieldErrors?: FieldErrors; // error tepat di bawah masing-masing kolom input
  values?: {
    name?: string;
    email?: string;
  };
  success?: string;
  resetUrl?: string;
};

const passwordRule = z
  .string()
  .min(8, "Password minimal 8 karakter")
  .max(72, "Password maksimal 72 karakter")
  .regex(/[A-Z]/, "Wajib mengandung minimal 1 huruf besar (A-Z)")
  .regex(/[a-z]/, "Wajib mengandung minimal 1 huruf kecil (a-z)")
  .regex(/[0-9]/, "Wajib mengandung minimal 1 angka (0-9)");

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Nama lengkap minimal 2 karakter")
      .max(60, "Nama lengkap maksimal 60 karakter"),
    email: z.string().trim().toLowerCase().email("Format alamat email tidak valid"),
    password: passwordRule,
    confirmPassword: z.string().min(1, "Konfirmasi password wajib diisi"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Konfirmasi password tidak cocok dengan password di atas",
    path: ["confirmPassword"],
  });

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Format alamat email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
  callbackUrl: z.string().optional(),
});

function sanitizeCallbackPath(raw: unknown): string {
  if (
    typeof raw === "string" &&
    raw.startsWith("/") &&
    !raw.startsWith("//") &&
    !raw.startsWith("/\\")
  ) {
    return raw;
  }
  return "/dashboard";
}

function extractFieldErrors(issues: z.ZodIssue[]): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const issue of issues) {
    const key = issue.path[0] as keyof FieldErrors | undefined;
    if (key && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

// =====================================================================
//  1. LOGIN DENGAN EMAIL & PASSWORD
// =====================================================================
export async function loginWithCredentialsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const rawEmail = String(formData.get("email") ?? "").trim();
  const rawPassword = String(formData.get("password") ?? "");
  const values = { email: rawEmail };

  const ip = getClientIp(await headers());

  // Rate limit per IP: maks 5 percobaan per menit
  const rl = await rateLimit(`login-cred:${ip}`, 5, 60);
  if (!rl.success) {
    return {
      values,
      fieldErrors: {
        password: "Terlalu banyak percobaan login. Silakan tunggu 1 menit.",
      },
    };
  }

  const parsed = loginSchema.safeParse({
    email: rawEmail,
    password: rawPassword,
    callbackUrl: formData.get("callbackUrl") || "/dashboard",
  });

  if (!parsed.success) {
    return {
      values,
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  const { email, password, callbackUrl } = parsed.data;
  const redirectTo = sanitizeCallbackPath(callbackUrl);

  // Rate limit tambahan per email untuk mencegah brute-force terdistribusi via rotasi IP
  const rlEmail = await rateLimit(`login-cred-email:${email}`, 10, 60);
  if (!rlEmail.success) {
    return {
      values,
      fieldErrors: {
        password: "Terlalu banyak percobaan login pada akun ini. Silakan tunggu 1 menit.",
      },
    };
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      passwordHash: true,
      isBanned: true,
      lockedUntil: true,
      failedLoginAttempts: true,
    },
  });

  if (existingUser?.isBanned) {
    return {
      values,
      fieldErrors: {
        email: "Akun ini telah dinonaktifkan. Silakan hubungi admin.",
      },
    };
  }

  if (existingUser?.lockedUntil && existingUser.lockedUntil > new Date()) {
    const minutesLeft = Math.ceil(
      (existingUser.lockedUntil.getTime() - Date.now()) / 60000,
    );
    return {
      values,
      fieldErrors: {
        password: `Akun dikunci sementara karena 5x salah password. Coba lagi dalam ${minutesLeft} menit.`,
      },
    };
  }

  if (existingUser && !existingUser.passwordHash) {
    return {
      values,
      fieldErrors: {
        email:
          "Email ini terdaftar lewat Google. Gunakan tombol 'Sign in with Google' atau menu 'Forgot Password?'.",
      },
    };
  }

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo,
    });
    return { values };
  } catch (err) {
    if (err instanceof AuthError) {
      return {
        values,
        fieldErrors: {
          password: "Email atau password yang kamu masukkan salah.",
        },
      };
    }
    throw err;
  }
}

// =====================================================================
//  2. LOGIN DENGAN GOOGLE
// =====================================================================
export async function loginWithGoogleAction(formData: FormData) {
  const ip = getClientIp(await headers());
  const { success } = await rateLimit(`login-google:${ip}`, 5, 60);
  if (!success) {
    redirect("/login?error=RateLimited");
  }
  const rawCallback = formData.get("callbackUrl");
  const redirectTo = sanitizeCallbackPath(rawCallback);
  await signIn("google", { redirectTo });
}

// =====================================================================
//  3. REGISTER AKUN BARU
// =====================================================================
export async function registerUserAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const rawName = String(formData.get("name") ?? "").trim();
  const rawEmail = String(formData.get("email") ?? "").trim();
  const values = { name: rawName, email: rawEmail };

  const ip = getClientIp(await headers());

  const rl = await rateLimit(`register:${ip}`, 3, 600);
  if (!rl.success) {
    return {
      values,
      error:
        "Terlalu banyak pendaftaran dari jaringan kamu. Silakan coba lagi beberapa menit lagi.",
    };
  }

  const parsed = registerSchema.safeParse({
    name: rawName,
    email: rawEmail,
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  });

  if (!parsed.success) {
    return {
      values,
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  const { name, email, password } = parsed.data;

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  // Cegah pengambilalihan akun Google / akun yang sudah terdaftar (wajib login dulu jika ingin tambah password di Profil)
  if (existing) {
    return {
      values,
      fieldErrors: {
        email: "Email ini sudah terdaftar. Silakan masuk di halaman Sign in.",
      },
    };
  }

  const passwordHash = hashPassword(password);
  const isLocalDevAdmin =
    process.env.NODE_ENV !== "production" && ADMIN_EMAILS.includes(email);

  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      emailVerified: null,
      role: isLocalDevAdmin ? "ADMIN" : "PARTICIPANT",
    },
  });

  await signIn("credentials", {
    email,
    password,
    redirectTo: "/dashboard",
  });

  return { values, success: "Akun berhasil dibuat!" };
}

// =====================================================================
//  4. FORGOT PASSWORD (BUAT TOKEN RESET SHA-256)
// =====================================================================
export async function requestPasswordResetAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const rawEmail = String(formData.get("email") ?? "").trim();
  const values = { email: rawEmail };

  const reqHeaders = await headers();
  const ip = getClientIp(reqHeaders);
  const rl = await rateLimit(`forgot-pw:${ip}`, 3, 300);
  if (!rl.success) {
    return {
      values,
      fieldErrors: {
        email: "Terlalu banyak permintaan reset password. Tunggu 5 menit.",
      },
    };
  }

  const emailCheck = z
    .string()
    .trim()
    .toLowerCase()
    .email("Masukkan format alamat email yang valid")
    .safeParse(rawEmail);

  if (!emailCheck.success) {
    return {
      values,
      fieldErrors: {
        email: emailCheck.error.issues[0]?.message ?? "Format email tidak valid",
      },
    };
  }

  const email = emailCheck.data;
  const emailActive = isEmailConfigured();

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true, isBanned: true },
  });

  const genericMessage = emailActive
    ? "Jika email terdaftar, tautan pengaturan ulang password telah dikirim ke kotak masuk email Anda (cek juga folder Spam)."
    : "Jika email terdaftar, tautan untuk mengatur ulang password telah dibuat.";

  if (!user || user.isBanned) {
    return { values, success: genericMessage };
  }

  await prisma.verificationToken.deleteMany({
    where: { identifier: `reset:${email}` },
  });

  const { rawToken, hashedToken } = generateSecureToken();
  const expires = new Date(Date.now() + 15 * 60 * 1000);

  await prisma.verificationToken.create({
    data: {
      identifier: `reset:${email}`,
      token: hashedToken,
      expires,
    },
  });

  const resetPath = `/reset-password?email=${encodeURIComponent(email)}&token=${rawToken}`;

  if (emailActive) {
    const fullResetUrl = `${resolveAppBaseUrl(reqHeaders)}${resetPath}`;
    try {
      await sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        resetUrl: fullResetUrl,
      });

      return {
        values,
        success: genericMessage,
      };
    } catch (err) {
      console.error("[auth] Failed to send password reset email:", err);
      await prisma.verificationToken
        .deleteMany({ where: { identifier: `reset:${email}` } })
        .catch(() => {});

      if (process.env.NODE_ENV !== "production") {
        return {
          values,
          error:
            err instanceof MailDeliveryError
              ? err.message
              : "Gagal mengirim email reset password. Periksa konfigurasi SMTP di .env.local lalu restart server.",
        };
      }

      return {
        values,
        error:
          "Layanan pengiriman email sedang mengalami gangguan. Silakan coba beberapa saat lagi.",
      };
    }
  }

  return {
    values,
    success: genericMessage,
    resetUrl: process.env.NODE_ENV !== "production" ? resetPath : undefined,
  };
}

// =====================================================================
//  5. RESET PASSWORD + REVOKE SEMUA TOKEN LAMA (tokenVersion + 1)
// =====================================================================
export async function resetPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const ip = getClientIp(await headers());
  const rl = await rateLimit(`reset-pw:${ip}`, 5, 300);
  if (!rl.success) {
    return {
      error: "Terlalu banyak percobaan reset password. Silakan tunggu 5 menit.",
    };
  }

  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const rawToken = String(formData.get("token") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!email || !rawToken) {
    return { error: "Token reset password tidak lengkap atau tidak valid." };
  }

  const checkPw = passwordRule.safeParse(password);
  if (!checkPw.success) {
    return {
      fieldErrors: {
        password: checkPw.error.issues[0]?.message ?? "Password belum memenuhi syarat.",
      },
    };
  }

  if (password !== confirmPassword) {
    return {
      fieldErrors: {
        confirmPassword: "Konfirmasi password tidak cocok dengan password baru.",
      },
    };
  }

  const hashedToken = hashToken(rawToken);
  const identifier = `reset:${email}`;

  const stored = await prisma.verificationToken.findUnique({
    where: {
      identifier_token: {
        identifier,
        token: hashedToken,
      },
    },
  });

  if (!stored || stored.expires < new Date()) {
    return {
      error:
        "Token sudah kedaluwarsa atau tidak valid. Silakan minta link reset baru.",
    };
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { email },
      data: {
        passwordHash: hashPassword(password),
        failedLoginAttempts: 0,
        lockedUntil: null,
        tokenVersion: { increment: 1 },
      },
    }),
    prisma.verificationToken.delete({
      where: {
        identifier_token: {
          identifier,
          token: hashedToken,
        },
      },
    }),
  ]);

  return {
    success:
      "Password berhasil diperbarui dan semua sesi perangkat lama telah dikeluarkan. Silakan Sign In.",
  };
}

// =====================================================================
//  6. KELUAR DARI SEMUA PERANGKAT (REVOKE SEMUA JWT TOKEN)
// =====================================================================
export async function revokeAllSessionsAction() {
  const session = await auth();
  if (session?.user?.id) {
    await prisma.user.update({
      where: { id: session.user.id },
      data: { tokenVersion: { increment: 1 } },
    });
  }
  await signOut({ redirectTo: "/login" });
}
