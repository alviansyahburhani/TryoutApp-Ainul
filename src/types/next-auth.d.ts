import type { DefaultSession } from "next-auth";
import "next-auth/jwt";

type AppRole = "ADMIN" | "PARTICIPANT";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: AppRole;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: AppRole;
    tokenVersion?: number;
    refreshedAt?: number;
  }
}
