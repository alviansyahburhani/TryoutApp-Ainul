import { randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";

const KEY_LENGTH = 64;

/**
 * Hash password menggunakan algoritma scrypt bawaan Node.js crypto
 * dengan random 16-byte salt (tahan serangan brute-force & timing attack).
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = scryptSync(password, salt, KEY_LENGTH).toString("hex");
  return `${salt}:${derivedKey}`;
}

/**
 * Verifikasi password dengan timingSafeEqual (anti timing-attack).
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  if (!password || password.length > 128) return false;
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;

  const keyBuffer = Buffer.from(keyHex, "hex");
  const derivedBuffer = scryptSync(password, salt, KEY_LENGTH);

  if (keyBuffer.length !== derivedBuffer.length) return false;
  return timingSafeEqual(keyBuffer, derivedBuffer);
}

/**
 * Buat pasangan token acak (rawToken dikirim ke user, hashedToken disimpan di DB).
 */
export function generateSecureToken(): { rawToken: string; hashedToken: string } {
  const rawToken = randomBytes(32).toString("hex");
  const hashedToken = hashToken(rawToken);
  return { rawToken, hashedToken };
}

/**
 * Hash token dengan SHA-256 sebelum disimpan/dicocokkan ke tabel verification_tokens.
 */
export function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}
