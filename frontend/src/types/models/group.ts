export type MemberRole = "admin" | "player";

export interface Group {
  id: number;
  name: string;
  timezone: string;
  defaultLocation: string | null;
  defaultDeadlineMinutes: number;
  defaultReminderMinutes: number;
  inviteEnabled: boolean;
  memberCount: number;
  myRole: MemberRole;
}

export interface MyGroupItem {
  id: number;
  name: string;
  timezone: string;
  myRole: MemberRole;
  memberCount: number;
  nextMatch: {
    id: number;
    scheduledAt: string;
    myStatus: "going" | "not_going" | null;
  } | null;
}

export interface CreateGroupBody {
  name: string;
  timezone?: string;
  defaultLocation?: string;
  defaultDeadlineMinutes?: number;
  defaultReminderMinutes?: number;
}

export type UpdateGroupBody = Partial<CreateGroupBody>;

export interface InvitePreview {
  groupName: string;
  memberCount: number;
}

export interface InviteCode {
  code: string;
  url: string;
}
