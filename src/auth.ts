import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { findUserByEmail } from "@/lib/email";
import { verifyPassword } from "@/lib/password";
import authConfig from "./auth.config";

// Email yang otomatis jadi ADMIN saat pertama kali daftar/login
export const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

// Cek ulang role, status ban, & tokenVersion ke database tiap 3 menit
const REFRESH_MS = 3 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 menit

const baseAdapter = PrismaAdapter(prisma);
const adapter: typeof baseAdapter = {
  ...baseAdapter,
  createUser: (data) =>
    baseAdapter.createUser!({
      ...data,
      email: data.email.trim().toLowerCase(),
    }),
  getUserByEmail: (email) => findUserByEmail(email),
};

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter,
  providers: [
    Google({
      allowDangerousEmailAccountLinking: true,
    }),
    Credentials({
      name: "Email & Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const email =
          typeof credentials?.email === "string"
            ? credentials.email.trim().toLowerCase()
            : "";
        const password =
          typeof credentials?.password === "string" ? credentials.password : "";

        if (!email || !password) return null;

        const user = await findUserByEmail(email);

        if (!user || !user.passwordHash || user.isBanned) {
          return null;
        }

        // Cek apakah akun sedang terkunci akibat salah password 5x
        if (user.lockedUntil && user.lockedUntil > new Date()) {
          return null;
        }

        const isValid = verifyPassword(password, user.passwordHash);

        if (!isValid) {
          const attempts = user.failedLoginAttempts + 1;
          const shouldLock = attempts >= MAX_FAILED_ATTEMPTS;

          await prisma.user.update({
            where: { id: user.id },
            data: {
              failedLoginAttempts: attempts,
              lockedUntil: shouldLock
                ? new Date(Date.now() + LOCK_DURATION_MS)
                : user.lockedUntil,
            },
          });

          if (shouldLock) {
            await prisma.auditLog.create({
              data: {
                actorId: user.id,
                action: "ACCOUNT_LOCKED_BRUTE_FORCE",
                targetType: "User",
                targetId: user.id,
                meta: { email, attempts },
              },
            });
          }

          return null;
        }

        // Login sukses -> reset penghitung gagal & catat waktu login
        await prisma.user.update({
          where: { id: user.id },
          data: {
            failedLoginAttempts: 0,
            lockedUntil: null,
            lastLoginAt: new Date(),
          },
        });

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
        };
      },
    }),
  ],
  events: {
    async createUser({ user }) {
      if (user.id && user.email && ADMIN_EMAILS.includes(user.email.toLowerCase())) {
        await prisma.user.update({
          where: { id: user.id },
          data: { role: "ADMIN" },
        });
      }
    },
    async signIn({ user, account }) {
      // Catat waktu login terbaru untuk Google OAuth maupun metode lainnya agar muncul paling atas di Data Pengguna
      if (user?.id && account?.provider !== "credentials") {
        const existing = await prisma.user.findUnique({
          where: { id: user.id },
          select: { emailVerified: true, passwordHash: true },
        });

        // Mitigasi Pre-Account Takeover: jika akun sebelumnya didaftarkan lewat /register tanpa verifikasi email
        // lalu pemilik sah email masuk via Google OAuth, cabut password yang belum terverifikasi & sesi lamanya.
        const wasUnverifiedPreRegistered =
          account?.provider === "google" &&
          existing &&
          !existing.emailVerified &&
          Boolean(existing.passwordHash);

        const shouldPromoteVerifiedAdmin =
          account?.provider === "google" &&
          Boolean(user.email) &&
          ADMIN_EMAILS.includes(user.email!.toLowerCase());

        await prisma.user.update({
          where: { id: user.id },
          data: {
            lastLoginAt: new Date(),
            failedLoginAttempts: 0,
            lockedUntil: null,
            ...(shouldPromoteVerifiedAdmin ? { role: "ADMIN" } : {}),
            ...(account?.provider === "google" && !existing?.emailVerified
              ? { emailVerified: new Date() }
              : {}),
            ...(wasUnverifiedPreRegistered
              ? {
                  passwordHash: null,
                  tokenVersion: { increment: 1 },
                }
              : {}),
          },
        });
      }
    },
  },
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account, profile }) {
      if (!user.email) return false;
      if (account?.provider === "google" && profile?.email_verified !== true) {
        return false;
      }
      const existing = await findUserByEmail(user.email);
      if (existing?.isBanned) return false;
      if (existing?.lockedUntil && existing.lockedUntil > new Date()) return false;
      return true;
    },
    async jwt({ token, user }) {
      if (user?.id) {
        token.id = user.id;
      }

      const refreshedAt =
        typeof token.refreshedAt === "number" ? token.refreshedAt : 0;
      const stale = !refreshedAt || Date.now() - refreshedAt > REFRESH_MS;
      const tokenId = typeof token.id === "string" ? token.id : "";

      if (tokenId && (user || stale)) {
        const dbUser = await prisma.user.findUnique({
          where: { id: tokenId },
          select: { role: true, isBanned: true, tokenVersion: true },
        });

        // Paksa logout jika user dihapus, di-ban, atau tokenVersion sudah naik (ganti password/revoke)
        if (!dbUser || dbUser.isBanned) return null;
        if (
          typeof token.tokenVersion === "number" &&
          token.tokenVersion !== dbUser.tokenVersion
        ) {
          return null;
        }

        token.role = dbUser.role;
        token.tokenVersion = dbUser.tokenVersion;
        token.refreshedAt = Date.now();
      }
      return token;
    },
  },
});
