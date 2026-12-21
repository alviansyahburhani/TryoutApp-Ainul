import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { isLifetimeDate } from "@/components/billing/billing-types";
import { prisma } from "@/lib/prisma";

/**
 * Menghasilkan nomor invoice unik berbasis waktu + angka acak kriptografis (`node:crypto`).
 * Format: INV-YYYYMMDD-XXXXXX
 */
export function generateSecureInvoiceNumber(now = new Date()): string {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const cryptoSuffix = randomInt(100000, 999999);
  return `INV-${yyyy}${mm}${dd}-${cryptoSuffix}`;
}

export function generateSecureClaimNumber(now = new Date()): string {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const cryptoSuffix = randomInt(100000, 999999);
  return `CLM-${yyyy}${mm}${dd}-${cryptoSuffix}`;
}

export function formatIdrCurrency(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatBriefDateId(date: Date): string {
  if (isLifetimeDate(date)) return "Lifetime Access";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

/**
 * Revalidasi terpusat seluruh route yang menampilkan status paket, invoice, pengguna, & chat.
 */
export function revalidateBillingEcosystemPaths(): void {
  revalidatePath("/");
  revalidatePath("/dashboard", "layout");
  revalidatePath("/dashboard/billing", "layout");
  revalidatePath("/dashboard/users");
  revalidatePath("/dashboard/chat");
}

/**
 * Sinkronisasi status masa berlaku pada tabel `orders` dan `subscriptions`
 * agar baris yang sudah melewati batas waktu otomatis tercatat `EXPIRED` di database.
 */
export async function syncExpiredBillingRecords(
  userId?: string,
  now = new Date(),
): Promise<void> {
  await Promise.all([
    prisma.order.updateMany({
      where: {
        ...(userId ? { userId } : {}),
        status: "PENDING",
        expiresAt: { lte: now },
      },
      data: { status: "EXPIRED" },
    }),
    prisma.subscription.updateMany({
      where: {
        ...(userId ? { userId } : {}),
        status: "ACTIVE",
        endsAt: { lte: now },
      },
      data: { status: "EXPIRED" },
    }),
  ]);
}
