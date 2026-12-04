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

const currentUrl = (groupId: number) => `${base(groupId)}/current`;

export const MatchService = {
  async getCurrent(groupId: number): Promise<MatchSummary> {
    const { data } = await api.get<MatchSummary>(currentUrl(groupId));
    return data;
  },
  /** Busca condicional (If-None-Match): `data` é null quando o servidor responde 304. */
  async getCurrentIfChanged(
    groupId: number,
    etag: string | null,
    signal?: AbortSignal,
  ): Promise<{ data: MatchSummary | null; etag: string | null }> {
    const res = await api.get<MatchSummary>(currentUrl(groupId), {
      headers: etag ? { "If-None-Match": etag } : undefined,
      validateStatus: (status) => (status >= 200 && status < 300) || status === 304,
      signal,
    });
    const header: unknown = res.headers?.etag;
    const next = typeof header === "string" ? header : etag;
    return { data: res.status === 304 ? null : res.data, etag: next };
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
