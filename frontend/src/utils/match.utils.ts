import type { AttendanceStatus, MatchSummary, MatchTotals } from "@/types/models/match";

export const emptyTotals: MatchTotals = {
  confirmed: 0,
  fieldPlayers: 0,
  goalkeepers: 0,
  guests: 0,
  totalPresent: 0,
  notGoing: 0,
  pending: 0,
};

/**
 * Atualização otimista do resumo ao votar. A resposta do servidor
 * sempre substitui este cálculo (ou é feito rollback em caso de erro).
 */
export function applyOptimisticAttendance(
  summary: MatchSummary,
  status: AttendanceStatus,
  guestsCount: number,
): MatchSummary {
  const t = { ...summary.totals };
  const prev = summary.myAttendance;
  if (prev) {
    if (prev.status === "going") {
      t.confirmed -= 1;
      t.guests -= prev.guestsCount;
      if (prev.goalkeeperSlot) t.goalkeepers -= 1;
    } else {
      t.notGoing -= 1;
    }
  } else {
    t.pending = Math.max(0, t.pending - 1);
  }
  const goalkeeperSlot = status === "going" ? (prev?.goalkeeperSlot ?? null) : null;
  const guests = status === "going" ? guestsCount : 0;
  if (status === "going") {
    t.confirmed += 1;
    t.guests += guests;
    if (goalkeeperSlot) t.goalkeepers += 1;
  } else {
    t.notGoing += 1;
  }
  t.fieldPlayers = t.confirmed - t.goalkeepers;
  t.totalPresent = t.confirmed + t.guests;
  return {
    ...summary,
    totals: t,
    myAttendance: { status, guestsCount: guests, goalkeeperSlot },
  };
}
