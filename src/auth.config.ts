import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

/**
 * Config ringan (tanpa Prisma) -> dipakai oleh proxy.ts.
 * Config lengkap (Google + Credentials + Prisma) ada di src/auth.ts.
 */
export default {
  providers: [
    Google({
      allowDangerousEmailAccountLinking: true,
    }),
  ],
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7, // 7 hari
  },
  callbacks: {
    session({ session, token }) {
      if (session.user && typeof token.id === "string") {
        session.user.id = token.id;
        session.user.role = token.role === "ADMIN" ? "ADMIN" : "PARTICIPANT";
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
