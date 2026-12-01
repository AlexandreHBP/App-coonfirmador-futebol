import type { MatchSummary } from "@/types/models/match";

export function makeSummary(overrides: Partial<MatchSummary> = {}): MatchSummary {
  return {
    match: {
      id: 1, groupId: 1, scheduledAt: "2026-12-05T23:30:00.000Z", responseDeadlineAt: "2026-12-05T21:30:00.000Z",
      reminderAt: null, location: null, status: "scheduled", timezone: "America/Sao_Paulo", canPlayerChange: true, canAdminChange: true,
    },
    totals: { confirmed: 0, fieldPlayers: 0, goalkeepers: 0, guests: 0, totalPresent: 0, notGoing: 0, pending: 3 },
    goalkeeperSlots: [{ slot: 1, user: null }, { slot: 2, user: null }],
    votes: { going: [], goalkeeper1: [], goalkeeper2: [], notGoing: [] },
    myAttendance: null,
    myRole: "player",
    ...overrides,
  };
}
