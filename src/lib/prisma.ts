import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const PRISMA_SCHEMA_VERSION = "2026-12-17-popular-free-plan-v1";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  prismaSchemaVersion?: string;
};

function createPrismaClient() {
  // Runtime aplikasi memakai transaction pooler Supabase (port 6543) dengan pool ramping agar hemat RAM VPS
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL!,
    max: 10,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
  });
  return new PrismaClient({ adapter });
}

const cachedClient = globalForPrisma.prisma;
const isCurrentSchema =
  Boolean(cachedClient) &&
  globalForPrisma.prismaSchemaVersion === PRISMA_SCHEMA_VERSION;

export const prisma =
  cachedClient && isCurrentSchema ? cachedClient : createPrismaClient();

globalForPrisma.prisma = prisma;
globalForPrisma.prismaSchemaVersion = PRISMA_SCHEMA_VERSION;
