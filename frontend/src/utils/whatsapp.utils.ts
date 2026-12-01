import type { MatchSummary } from "@/types/models/match";
import { formatDateTime } from "./date.utils";
import { onlyDigits } from "./phone.utils";

export function buildWhatsAppLink(phone: string | null, text: string): string {
  const base = phone ? `https://wa.me/${onlyDigits(phone)}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(text)}`;
}

export function buildInviteMessage(groupName: string, url: string): string {
  return `Bora jogar! Entre no racha "${groupName}" para confirmar sua presença: ${url}`;
}

/** Texto da lista de confirmados, para colar no WhatsApp. */
export function buildListText(summary: MatchSummary, groupName: string): string {
  const { match, votes, totals } = summary;
  if (!match) return `${groupName}: sem jogo marcado.`;
  const line = (v: { name: string; guestsCount: number }) =>
    `- ${v.name}${v.guestsCount > 0 ? ` (+${v.guestsCount})` : ""}`;
  const parts = [
    `*${groupName}* - ${formatDateTime(match.scheduledAt, match.timezone)}`,
    match.location ? `Local: ${match.location}` : "",
    "",
    `*Vão jogar (${totals.confirmed})*`,
    ...votes.going.map(line),
    "",
    `*Goleiro 1:* ${votes.goalkeeper1[0]?.name ?? "livre"}`,
    `*Goleiro 2:* ${votes.goalkeeper2[0]?.name ?? "livre"}`,
    "",
    `*Não vão (${totals.notGoing})*`,
    ...votes.notGoing.map(line),
    "",
    `Total de presentes: ${totals.totalPresent} (avulsos: ${totals.guests})`,
  ];
  return parts.filter((p, i) => p !== "" || parts[i - 1] !== "").join("\n");
}
