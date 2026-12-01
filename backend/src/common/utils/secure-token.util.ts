/** Random URL-safe tokens and their SHA-256 hash (only the hash is stored). */
import { createHash, randomBytes } from 'crypto';

export function generateToken(bytes: number): string {
  return randomBytes(bytes).toString('base64url');
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
