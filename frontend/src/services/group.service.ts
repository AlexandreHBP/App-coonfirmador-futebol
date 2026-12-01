import api from "./api";
import type {
  CreateGroupBody,
  Group,
  InviteCode,
  InvitePreview,
  MyGroupItem,
  UpdateGroupBody,
} from "@/types/models/group";
import type { AuthResponse, Paginated } from "@/types/models/user";

export const GroupService = {
  async listMine(page = 1, limit = 50): Promise<Paginated<MyGroupItem>> {
    const { data } = await api.get<Paginated<MyGroupItem>>("/v1/groups", { params: { page, limit } });
    return data;
  },
  async create(body: CreateGroupBody): Promise<Group> {
    const { data } = await api.post<Group>("/v1/groups", body);
    return data;
  },
  async findOne(groupId: number): Promise<Group> {
    const { data } = await api.get<Group>(`/v1/groups/${groupId}`);
    return data;
  },
  async update(groupId: number, body: UpdateGroupBody): Promise<Group> {
    const { data } = await api.patch<Group>(`/v1/groups/${groupId}`, body);
    return data;
  },
  async regenerateInvite(groupId: number): Promise<InviteCode> {
    const { data } = await api.post<InviteCode>(`/v1/groups/${groupId}/invite-code`);
    return data;
  },
  async disableInvite(groupId: number): Promise<void> {
    await api.delete(`/v1/groups/${groupId}/invite-code`);
  },
  async previewInvite(code: string): Promise<InvitePreview> {
    const { data } = await api.get<InvitePreview>(`/v1/invites/${code}`);
    return data;
  },
  async quickJoin(code: string, body: { name: string; phone: string }): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>(`/v1/invites/${code}/quick-join`, body);
    return data;
  },
  async join(code: string): Promise<Group> {
    const { data } = await api.post<Group>("/v1/groups/join", { code });
    return data;
  },
};
