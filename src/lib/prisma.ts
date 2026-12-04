import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient() {
  // Runtime aplikasi memakai transaction pooler Supabase (port 6543)
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
  return new PrismaClient({ adapter });
}

const cachedClient = globalForPrisma.prisma;
const hasLatestModels =
  cachedClient && "landingConfig" in (cachedClient as Record<string, unknown>);

export const prisma = hasLatestModels ? cachedClient : createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
