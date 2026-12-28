import type { Prisma } from "@/generated/prisma/client";

/**
 * Filter Prisma untuk membedakan langganan Member Pro Penuh (`coversAll: true`)
 * dari langganan Paket Tryout Gratis Bersyarat (`coversAll: false`).
 *
 * Menggunakan stempel permanen `planCoversAll: true` sehingga penghapusan Paket Gratis
 * tidak pernah menaikkan status peserta gratis menjadi Member Pro, sembari tetap
 * backward-compatible apabila sebuah Plan Pro berbayar lama dihapus (`planId: null`).
 */
export const PRO_SUBSCRIPTION_WHERE: Prisma.SubscriptionWhereInput = {
  planCoversAll: true,
  OR: [
    { plan: { coversAll: true } },
    {
      planId: null,
      OR: [{ orderId: null }, { order: { totalAmount: { gt: 0 } } }],
    },
  ],
};

/**
 * Pemeriksaan in-memory apakah suatu objek Subscription merupakan Member Pro Penuh.
 */
export function isProSubscriptionRecord(sub: {
  planId?: string | null;
  orderId?: string | null;
  planCoversAll?: boolean | null;
  plan?: { coversAll: boolean } | null;
  order?: { totalAmount: number } | null;
}): boolean {
  if (sub.planCoversAll === false) {
    return false;
  }
  if (sub.plan) {
    return sub.plan.coversAll === true;
  }
  if (!sub.planId) {
    if (!sub.order) return true;
    return sub.order.totalAmount > 0;
  }
  return false;
}

export type UnlockedTryoutAccessInfo = {
  planId: string;
  planName: string;
  endsAtIso: string;
};

/**
 * Pengecekan terpusat apakah user berhak mengakses seluruh nomor soal & pembahasan pada 1 Tryout:
 * - ADMIN atau Member Pro (`isPremium === true`) -> akses semua tryout
 * - Peserta dengan Paket Gratis Bersyarat aktif -> HANYA tryout yang ID-nya terdaftar di `unlockedTryoutIds`
 */
export function hasFullTryoutAccess(
  user: {
    role?: string;
    isPremium: boolean;
    unlockedTryoutIds?: string[];
  },
  tryoutId: string,
): boolean {
  if (user.role === "ADMIN" || user.isPremium) {
    return true;
  }
  return Boolean(user.unlockedTryoutIds?.includes(tryoutId));
}
