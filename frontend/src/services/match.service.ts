import api from "./api";
import type {
  AdminSetAttendanceBody,
  AttendanceAdminItem,
  GoalkeeperSlotNumber,
  Match,
  MatchBody,
  MatchSummary,
  UpsertAttendanceBody,
} from "@/types/models/match";
import type { Paginated } from "@/types/models/user";

const base = (groupId: number) => `/v1/groups/${groupId}/matches`;

export const MatchService = {
  async getCurrent(groupId: number): Promise<MatchSummary> {
    const { data } = await api.get<MatchSummary>(`${base(groupId)}/current`);
    return data;
  },
  async list(groupId: number, page = 1, limit = 20): Promise<Paginated<Match>> {
    const { data } = await api.get<Paginated<Match>>(base(groupId), { params: { page, limit } });
    return data;
  },
  async create(groupId: number, body: MatchBody): Promise<Match> {
    const { data } = await api.post<Match>(base(groupId), body);
    return data;
  },
  async update(groupId: number, matchId: number, body: MatchBody): Promise<Match> {
    const { data } = await api.patch<Match>(`${base(groupId)}/${matchId}`, body);
    return data;
  },
  async finish(groupId: number, matchId: number): Promise<Match> {
    const { data } = await api.post<Match>(`${base(groupId)}/${matchId}/finish`);
    return data;
  },
  async cancel(groupId: number, matchId: number): Promise<Match> {
    const { data } = await api.post<Match>(`${base(groupId)}/${matchId}/cancel`);
    return data;
  },
  async listAttendances(groupId: number, matchId: number): Promise<AttendanceAdminItem[]> {
    const { data } = await api.get<AttendanceAdminItem[]>(`${base(groupId)}/${matchId}/attendances`);
    return data;
  },
  async upsertMyAttendance(groupId: number, matchId: number, body: UpsertAttendanceBody): Promise<MatchSummary> {
    const { data } = await api.put<MatchSummary>(`${base(groupId)}/${matchId}/attendance/me`, body);
    return data;
  },
  async adminSetAttendance(
    groupId: number,
    matchId: number,
    userId: number,
    body: AdminSetAttendanceBody,
  ): Promise<MatchSummary> {
    const { data } = await api.put<MatchSummary>(`${base(groupId)}/${matchId}/attendances/${userId}`, body);
    return data;
  },
  async claimGoalkeeper(groupId: number, matchId: number, slot: GoalkeeperSlotNumber): Promise<MatchSummary> {
    const { data } = await api.put<MatchSummary>(`${base(groupId)}/${matchId}/goalkeepers/${slot}`);
    return data;
  },
  async releaseGoalkeeper(groupId: number, matchId: number, slot: GoalkeeperSlotNumber): Promise<MatchSummary> {
    const { data } = await api.delete<MatchSummary>(`${base(groupId)}/${matchId}/goalkeepers/${slot}`);
    return data;
  },
};
