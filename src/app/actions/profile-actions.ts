"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/password";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

export type ProfileFieldErrors = {
  name?: string;
  gender?: string;
  whatsapp?: string;
  domicile?: string;
  institution?: string;
};

export type ProfileActionState = {
  error?: string;
  success?: string;
  fieldErrors?: ProfileFieldErrors;
};

export type PasswordFieldErrors = {
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
};

export type PasswordActionState = {
  error?: string;
  success?: string;
  fieldErrors?: PasswordFieldErrors;
};

/**
 * Bersihkan input nomor WA setelah prefix +62:
 * - Hanya ambil angka
 * - Jika user masih ketik "08..." atau "628...", potong menjadi "8..."
 */
function normalizeWhatsappLocalPart(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("628")) {
    digits = digits.slice(2);
  } else if (digits.startsWith("08")) {
    digits = digits.slice(1);
  } else if (digits.startsWith("0")) {
    digits = digits.replace(/^0+/, "");
  }
  return digits;
}

const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter")
    .max(60, "Nama lengkap maksimal 60 karakter"),
  gender: z.enum(["MALE", "FEMALE"], {
    message: "Pilih jenis kelamin (Laki-Laki atau Perempuan)",
  }),
  whatsappLocal: z
    .string()
    .regex(
      /^8[1-9][0-9]{7,11}$/,
      "Masukkan nomor WhatsApp aktif dimulai angka 8 (contoh: 81234567890)",
    ),
  domicile: z
    .string()
    .trim()
    .min(5, "Alamat domisili minimal 5 karakter (contoh: Kota Makassar, Sulawesi Selatan)")
    .max(250, "Alamat domisili maksimal 250 karakter"),
  institution: z
    .string()
    .trim()
    .max(100, "Nama instansi maksimal 100 karakter")
    .optional()
    .or(z.literal("")),
});

const newPasswordRule = z
  .string()
  .min(8, "Password baru minimal 8 karakter")
  .max(72, "Password baru maksimal 72 karakter")
  .regex(/[A-Z]/, "Wajib mengandung minimal 1 huruf besar (A-Z)")
  .regex(/[a-z]/, "Wajib mengandung minimal 1 huruf kecil (a-z)")
  .regex(/[0-9]/, "Wajib mengandung minimal 1 angka (0-9)");

export async function saveProfileAction(
  _prev: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const rawName = String(formData.get("name") ?? "");
  const rawGender = String(formData.get("gender") ?? "");
  const rawWhatsapp = String(formData.get("whatsapp") ?? "");
  const rawDomicile = String(formData.get("domicile") ?? "");
  const rawInstitution = String(formData.get("institution") ?? "");
  const mode = String(formData.get("mode") ?? "onboarding");

  const whatsappLocal = normalizeWhatsappLocalPart(rawWhatsapp);

  const parsed = profileSchema.safeParse({
    name: rawName,
    gender: rawGender,
    whatsappLocal,
    domicile: rawDomicile,
    institution: rawInstitution,
  });

  if (!parsed.success) {
    const fieldErrors: ProfileFieldErrors = {};
    for (const issue of parsed.error.issues) {
      const pathKey = issue.path[0];
      const key: keyof ProfileFieldErrors =
        pathKey === "whatsappLocal"
          ? "whatsapp"
          : (pathKey as keyof ProfileFieldErrors);
      if (key && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return { fieldErrors };
  }

  const { name, gender, domicile, institution } = parsed.data;
  const fullWhatsapp = `62${parsed.data.whatsappLocal}`; // Selalu tersimpan 628xxxxx

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      name,
      gender,
      whatsapp: fullWhatsapp,
      domicile,
      institution: institution || null,
      profileCompletedAt: new Date(),
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/billing");
  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard/users");

  if (mode === "onboarding") {
    const rawNext = String(formData.get("nextPath") ?? "").trim();
    const safeNext =
      rawNext.startsWith("/") && !rawNext.startsWith("//") && !rawNext.startsWith("/\\")
        ? rawNext
        : "/dashboard";
    redirect(safeNext);
  }

  return {
    success: "Profil kamu berhasil diperbarui!",
  };
}

export async function completeProfileModalAction(input: {
  name: string;
  gender: string;
  whatsapp: string;
  domicile: string;
  institution?: string;
}): Promise<{
  ok: boolean;
  error?: string;
  fieldErrors?: ProfileFieldErrors;
}> {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false,
      error: "Sesi login berakhir. Silakan muat ulang halaman dan login kembali.",
    };
  }

  const whatsappLocal = normalizeWhatsappLocalPart(input.whatsapp ?? "");

  const parsed = profileSchema.safeParse({
    name: input.name ?? "",
    gender: input.gender ?? "",
    whatsappLocal,
    domicile: input.domicile ?? "",
    institution: input.institution ?? "",
  });

  if (!parsed.success) {
    const fieldErrors: ProfileFieldErrors = {};
    for (const issue of parsed.error.issues) {
      const pathKey = issue.path[0];
      const key: keyof ProfileFieldErrors =
        pathKey === "whatsappLocal"
          ? "whatsapp"
          : (pathKey as keyof ProfileFieldErrors);
      if (key && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return { ok: false, fieldErrors };
  }

  const { name, gender, domicile, institution } = parsed.data;
  const fullWhatsapp = `62${parsed.data.whatsappLocal}`;

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      name,
      gender,
      whatsapp: fullWhatsapp,
      domicile,
      institution: institution || null,
      profileCompletedAt: new Date(),
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/billing");
  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard/users");

  return { ok: true };
}

// =====================================================================
//  UBAH / BUAT PASSWORD DARI HALAMAN PROFIL (/dashboard/profile)
// =====================================================================
export async function changePasswordAction(
  _prev: PasswordActionState,
  formData: FormData,
): Promise<PasswordActionState> {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const ip = getClientIp(await headers());
  // Rate limit: maks 5 percobaan per 5 menit per user/IP
  const rl = await rateLimit(`change-pw:${session.user.id}:${ip}`, 5, 300);
  if (!rl.success) {
    return {
      error:
        "Terlalu banyak percobaan mengubah kata sandi. Silakan tunggu 5 menit.",
    };
  }

  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  const revokeOtherDevices = formData.get("revokeOtherDevices") === "on";

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, passwordHash: true },
  });

  if (!dbUser) redirect("/login");

  // 1. Jika user sudah punya password sebelumnya, wajib verifikasi password lama
  if (dbUser.passwordHash) {
    if (!currentPassword) {
      return {
        fieldErrors: {
          currentPassword: "Kata sandi saat ini wajib diisi.",
        },
      };
    }

    const isCurrentValid = verifyPassword(currentPassword, dbUser.passwordHash);
    if (!isCurrentValid) {
      return {
        fieldErrors: {
          currentPassword: "Kata sandi saat ini yang kamu masukkan salah.",
        },
      };
    }
  }

  // 2. Validasi kekuatan password baru
  const checkNew = newPasswordRule.safeParse(newPassword);
  if (!checkNew.success) {
    return {
      fieldErrors: {
        newPassword:
          checkNew.error.issues[0]?.message ??
          "Kata sandi baru belum memenuhi syarat.",
      },
    };
  }

  // 3. Cegah password baru yang sama persis dengan password lama
  if (dbUser.passwordHash && currentPassword === newPassword) {
    return {
      fieldErrors: {
        newPassword:
          "Kata sandi baru tidak boleh sama dengan kata sandi saat ini.",
      },
    };
  }

  // 4. Pastikan konfirmasi password cocok
  if (newPassword !== confirmPassword) {
    return {
      fieldErrors: {
        confirmPassword:
          "Konfirmasi kata sandi tidak cocok dengan kata sandi baru.",
      },
    };
  }

  // 5. Simpan hash scrypt baru & catat ke AuditLog
  await prisma.$transaction([
    prisma.user.update({
      where: { id: dbUser.id },
      data: {
        passwordHash: hashPassword(newPassword),
        failedLoginAttempts: 0,
        lockedUntil: null,
        ...(revokeOtherDevices ? { tokenVersion: { increment: 1 } } : {}),
      },
    }),
    prisma.auditLog.create({
      data: {
        actorId: dbUser.id,
        action: dbUser.passwordHash ? "PASSWORD_CHANGED" : "PASSWORD_CREATED",
        targetType: "User",
        targetId: dbUser.id,
        meta: { revokeOtherDevices },
      },
    }),
  ]);

  revalidatePath("/dashboard/profile");

  return {
    success: dbUser.passwordHash
      ? "Kata sandi berhasil diperbarui!"
      : "Kata sandi berhasil dibuat! Sekarang kamu juga bisa login menggunakan Email & Password.",
  };
}
