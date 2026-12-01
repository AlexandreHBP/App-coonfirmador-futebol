/**
 * Datas: a API fala ISO UTC; a tela mostra e edita no fuso do GRUPO
 * (todos precisam ver a mesma hora local do jogo).
 */
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import "dayjs/locale/pt-br";

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.locale("pt-br");

export const DEFAULT_TIMEZONE = "America/Sao_Paulo";

const inZone = (iso: string, tz: string) => dayjs.utc(iso).tz(tz);

/** "sáb, 06/12 às 20:30" */
export function formatDateTime(iso: string, tz = DEFAULT_TIMEZONE): string {
  return inZone(iso, tz).format("ddd, DD/MM [às] HH:mm");
}

/** "sáb 20:30" (curto, para prazos) */
export function formatShort(iso: string, tz = DEFAULT_TIMEZONE): string {
  return inZone(iso, tz).format("ddd HH[h]mm").replace("h00", "h");
}

export function formatFull(iso: string, tz = DEFAULT_TIMEZONE): string {
  return inZone(iso, tz).format("dddd, DD [de] MMMM [às] HH:mm");
}

export function formatDayMonth(iso: string, tz = DEFAULT_TIMEZONE): string {
  return inZone(iso, tz).format("DD/MM/YYYY HH:mm");
}

/** Converte data (YYYY-MM-DD) + hora (HH:mm) do fuso do grupo em ISO UTC. */
export function toUtcIso(date: string, time: string, tz = DEFAULT_TIMEZONE): string {
  return dayjs.tz(`${date} ${time}`, "YYYY-MM-DD HH:mm", tz).utc().toISOString();
}

/** Separa um ISO UTC em { date, time } no fuso do grupo (para os inputs). */
export function splitInZone(iso: string, tz = DEFAULT_TIMEZONE): { date: string; time: string } {
  const d = inZone(iso, tz);
  return { date: d.format("YYYY-MM-DD"), time: d.format("HH:mm") };
}

/** Prazo padrão: `minutes` antes do jogo. */
export function minusMinutesIso(iso: string, minutes: number): string {
  return dayjs.utc(iso).subtract(minutes, "minute").toISOString();
}

export function isFuture(iso: string): boolean {
  return dayjs.utc(iso).isAfter(dayjs.utc());
}

export function formatRelative(iso: string, tz = DEFAULT_TIMEZONE): string {
  return inZone(iso, tz).format("DD/MM HH:mm");
}
