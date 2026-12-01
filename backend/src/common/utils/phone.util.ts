/**
 * Normalizes a Brazilian phone number to digits only with country code (55 + DDD + number).
 * Numbers with 10-11 digits get the 55 prefix; other lengths are kept as typed (digits only).
 */
export function normalizePhone(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const digits = value.replace(/\D/g, '');
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return digits;
}

export const PHONE_REGEX = /^\d{12,15}$/;
