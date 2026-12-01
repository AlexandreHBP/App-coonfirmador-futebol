import type { MemberRole } from "./group";

export interface Member {
  id: number;
  userId: number;
  name: string;
  phone: string | null;
  role: MemberRole;
  hasPersonalLink: boolean;
  createdAt: string;
}

export interface PersonalLink {
  member: Member;
  /** Nulo quando o telefone já tem conta: a pessoa entra por código ou convite. */
  token: string | null;
  url: string | null;
}
