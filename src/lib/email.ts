import { prisma } from "@/lib/prisma";

/**
 * Mengubah email ke bentuk dasar (lowercase, dan khusus Gmail/Googlemail
 * mengabaikan titik '.' serta alias '+...' karena masuk ke kotak masuk yang sama).
 */
export function getCanonicalEmail(rawEmail: string): {
  normalized: string;
  isGmail: boolean;
  gmailLocalBase: string;
} {
  const normalized = rawEmail.trim().toLowerCase();
  const atIndex = normalized.lastIndexOf("@");
  if (atIndex <= 0) {
    return { normalized, isGmail: false, gmailLocalBase: "" };
  }

  const localPart = normalized.slice(0, atIndex);
  const domain = normalized.slice(atIndex + 1);
  const isGmail = domain === "gmail.com" || domain === "googlemail.com";
  const gmailLocalBase = isGmail
    ? (localPart.split("+")[0] ?? localPart).replace(/\./g, "")
    : "";

  return { normalized, isGmail, gmailLocalBase };
}

/**
 * Mencari akun User berdasarkan email (mendukung pencocokan case-insensitive
 * serta variasi titik/alias '+' pada Gmail agar 1 email tidak bisa membuat 2 akun).
 */
export async function findUserByEmail(rawEmail: string) {
  const { normalized, isGmail, gmailLocalBase } = getCanonicalEmail(rawEmail);
  if (!normalized) return null;

  // 1. Jalur cepat lewat unique index
  const exact = await prisma.user.findUnique({
    where: { email: normalized },
  });
  if (exact) return exact;

  // 2. Cek variasi huruf kapital atau variasi titik/alias '+' pada Gmail
  const matches = await prisma.$queryRaw<Array<{ id: string }>>`
    SELECT id FROM users
    WHERE LOWER(email) = ${normalized}
       OR (
         ${isGmail} = true
         AND LOWER(SPLIT_PART(email, '@', 2)) IN ('gmail.com', 'googlemail.com')
         AND REPLACE(SPLIT_PART(LOWER(SPLIT_PART(email, '@', 1)), '+', 1), '.', '') = ${gmailLocalBase}
       )
    ORDER BY "createdAt" ASC
    LIMIT 1
  `;

  const matchedId = matches[0]?.id;
  if (!matchedId) return null;

  return prisma.user.findUnique({
    where: { id: matchedId },
  });
}
