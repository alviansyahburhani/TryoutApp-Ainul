import { prisma } from "@/lib/prisma";

export type RateLimitResult = {
  success: boolean;
  remaining: number;
  reset: number;
};

// Cache in-memory singkat untuk langsung menolak IP yang sudah terblokir
// tanpa perlu hit database lagi selama window belum habis.
const blockedCache = new Map<string, number>();

/**
 * Rate Limiter 100% Gratis berbasis PostgreSQL (Supabase) + In-Memory Fast-Reject.
 * Menggunakan atomic UPSERT SQL sehingga aman dari race-condition dan
 * tetap persisten walaupun dideploy di serverless (Vercel).
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const now = Date.now();

  // 1. Fast-reject dari memori jika IP ini sudah tercatat melebihi limit
  const blockedUntil = blockedCache.get(key);
  if (blockedUntil && blockedUntil > now) {
    return {
      success: false,
      remaining: 0,
      reset: blockedUntil,
    };
  }
  if (blockedUntil && blockedUntil <= now) {
    blockedCache.delete(key);
  }

  const nextReset = new Date(now + windowSeconds * 1000);

  try {
    // 2. Atomic UPSERT di PostgreSQL:
    // - Jika belum ada -> buat baru dengan count = 1
    // - Jika sudah ada tapi sudah lewat resetAt -> reset count = 1 & perbarui resetAt
    // - Jika masih dalam window aktif -> naikkan count + 1
    const rows = await prisma.$queryRaw<
      Array<{ count: number; reset_at: Date }>
    >`
      INSERT INTO "rate_limit_buckets" ("key", "count", "resetAt", "updatedAt")
      VALUES (${key}, 1, ${nextReset}, NOW())
      ON CONFLICT ("key") DO UPDATE
      SET
        "count" = CASE
          WHEN "rate_limit_buckets"."resetAt" <= NOW() THEN 1
          ELSE "rate_limit_buckets"."count" + 1
        END,
        "resetAt" = CASE
          WHEN "rate_limit_buckets"."resetAt" <= NOW() THEN ${nextReset}
          ELSE "rate_limit_buckets"."resetAt"
        END,
        "updatedAt" = NOW()
      RETURNING "count", "resetAt" AS "reset_at";
    `;

    const row = rows[0];
    const count = Number(row?.count ?? 1);
    const resetMs = row?.reset_at ? new Date(row.reset_at).getTime() : nextReset.getTime();
    const success = count <= limit;

    if (!success) {
      if (blockedCache.size > 5000) {
        blockedCache.clear();
      }
      blockedCache.set(key, resetMs);
    }

    // Bersihkan bucket lama yang sudah kadaluwarsa secara berkala (non-blocking, ~2% request)
    if (Math.random() < 0.02) {
      prisma.rateLimitBucket
        .deleteMany({
          where: { resetAt: { lt: new Date(now - 3600 * 1000) } },
        })
        .catch(() => undefined);
    }

    return {
      success,
      remaining: Math.max(0, limit - count),
      reset: resetMs,
    };
  } catch {
    // Fallback aman jika koneksi DB sedang gangguan sesaat
    return {
      success: true,
      remaining: 1,
      reset: nextReset.getTime(),
    };
  }
}

export function getClientIp(headers: Headers): string {
  // Prioritaskan header yang disetel langsung oleh CDN/Reverse Proxy tepercaya (Cloudflare / Nginx / Vercel)
  // sebelum membaca x-forwarded-for dari hop paling kanan agar tidak mudah di-spoof client.
  const cfIp = headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp.slice(0, 64);

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);

  const xff = headers.get("x-forwarded-for");
  if (xff) {
    const hops = xff
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const trustedHop = hops[hops.length - 1];
    if (trustedHop) return trustedHop.slice(0, 64);
  }

  return "127.0.0.1";
}
