/** Telefone: máscara de digitação (DD) 9XXXX-XXXX e normalização para a API. */

export const onlyDigits = (value: string): string => value.replace(/\D/g, "");

/** Máscara brasileira; aceita o DDI 55 quando o usuário cola o número completo. */
export function maskPhone(value: string): string {
  let d = onlyDigits(value);
  if (d.length > 11 && d.startsWith("55")) d = d.slice(2);
  d = d.slice(0, 11);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** Só dígitos, com DDI 55 quando o número tem 10-11 dígitos. */
export function toApiPhone(value: string): string {
  const d = onlyDigits(value);
  return d.length === 10 || d.length === 11 ? `55${d}` : d;
}

export const isValidPhone = (value: string): boolean => /^\d{12,15}$/.test(toApiPhone(value));

/** Exibe um telefone vindo da API (55DDNNNNNNNNN) com máscara. */
export function formatApiPhone(phone: string | null): string {
  return phone ? maskPhone(phone) : "";
}
