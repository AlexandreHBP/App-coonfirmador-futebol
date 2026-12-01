import api from "./api";
import type { MemberRole } from "@/types/models/group";
import type { Member, PersonalLink } from "@/types/models/member";

export const MemberService = {
  async findAll(groupId: number): Promise<Member[]> {
    const { data } = await api.get<Member[]>(`/v1/groups/${groupId}/members`);
    return data;
  },
  async create(groupId: number, body: { name: string; phone: string }): Promise<PersonalLink> {
    const { data } = await api.post<PersonalLink>(`/v1/groups/${groupId}/members`, body);
    return data;
  },
  async updateRole(groupId: number, memberId: number, role: MemberRole): Promise<Member> {
    const { data } = await api.patch<Member>(`/v1/groups/${groupId}/members/${memberId}`, { role });
    return data;
  },
  async remove(groupId: number, memberId: number): Promise<void> {
    await api.delete(`/v1/groups/${groupId}/members/${memberId}`);
  },
  async leave(groupId: number): Promise<void> {
    await api.delete(`/v1/groups/${groupId}/members/me`);
  },
  async regenerateLink(groupId: number, memberId: number): Promise<PersonalLink> {
    const { data } = await api.post<PersonalLink>(`/v1/groups/${groupId}/members/${memberId}/personal-link`);
    return data;
  },
};
