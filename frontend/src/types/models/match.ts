import type { MemberRole } from "./group";

export type MatchStatus = "scheduled" | "finished" | "cancelled";
export type AttendanceStatus = "going" | "not_going";
export type GoalkeeperSlotNumber = 1 | 2;

export interface Match {
  id: number;
  groupId: number;
  scheduledAt: string;
  responseDeadlineAt: string;
  reminderAt: string | null;
  location: string | null;
  status: MatchStatus;
  timezone: string;
  canPlayerChange: boolean;
  canAdminChange: boolean;
}

export interface MatchTotals {
  confirmed: number;
  fieldPlayers: number;
  goalkeepers: number;
  guests: number;
  totalPresent: number;
  notGoing: number;
  pending: number;
}

export interface VoteItem {
  userId: number;
  name: string;
  guestsCount: number;
}

export interface GoalkeeperSlot {
  slot: GoalkeeperSlotNumber;
  user: { id: number; name: string } | null;
}

export interface MyAttendance {
  status: AttendanceStatus;
  guestsCount: number;
  goalkeeperSlot: GoalkeeperSlotNumber | null;
}

export interface MatchSummary {
  match: Match | null;
  totals: MatchTotals;
  goalkeeperSlots: GoalkeeperSlot[];
  votes: {
    going: VoteItem[];
    goalkeeper1: VoteItem[];
    goalkeeper2: VoteItem[];
    notGoing: VoteItem[];
  };
  myAttendance: MyAttendance | null;
  myRole: MemberRole;
}

export interface UpsertAttendanceBody {
  status: AttendanceStatus;
  guestsCount: number;
}

export interface AdminSetAttendanceBody extends UpsertAttendanceBody {
  goalkeeperSlot?: GoalkeeperSlotNumber | null;
}

export interface MatchBody {
  scheduledAt?: string;
  responseDeadlineAt?: string;
  reminderAt?: string | null;
  location?: string | null;
}

export interface AttendanceAdminItem {
  userId: number;
  name: string;
  phone: string | null;
  status: AttendanceStatus | "pending";
  guestsCount: number;
  goalkeeperSlot: GoalkeeperSlotNumber | null;
}
