/** Segregated contracts of the matches use-cases. */
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { Paginated } from '@/common/dto/pagination.dto';
import {
  AdminSetAttendanceDto,
  UpsertAttendanceDto,
} from '../dto/attendance.dto';
import { CreateMatchDto, UpdateMatchDto } from '../dto/create-match.dto';
import { ListMatchesQueryDto } from '../dto/list-matches-query.dto';
import { MatchResponseDto } from '../dto/match-response.dto';
import {
  AttendanceAdminItemResponseDto,
  MatchSummaryResponseDto,
} from '../dto/match-summary-response.dto';
import { Match } from '../entities/match.entity';

export interface CreateMatch {
  createMatch(
    ctx: GroupMembershipContext,
    dto: CreateMatchDto,
  ): Promise<MatchResponseDto>;
}
export interface UpdateMatch {
  updateMatch(
    ctx: GroupMembershipContext,
    matchId: number,
    dto: UpdateMatchDto,
  ): Promise<MatchResponseDto>;
}
export interface FinishMatch {
  finishMatch(
    ctx: GroupMembershipContext,
    matchId: number,
  ): Promise<MatchResponseDto>;
}
export interface CancelMatch {
  cancelMatch(
    ctx: GroupMembershipContext,
    matchId: number,
  ): Promise<MatchResponseDto>;
}
export interface GetCurrentMatch {
  getCurrentMatch(
    ctx: GroupMembershipContext,
  ): Promise<MatchSummaryResponseDto>;
}
export interface GetMatchSummary {
  getMatchSummary(
    ctx: GroupMembershipContext,
    matchId: number,
  ): Promise<MatchSummaryResponseDto>;
}
export interface ListMatches {
  listMatches(
    ctx: GroupMembershipContext,
    query: ListMatchesQueryDto,
  ): Promise<Paginated<MatchResponseDto>>;
}
export interface BuildMatchSummary {
  buildMatchSummary(
    ctx: GroupMembershipContext,
    match: Match | null,
  ): Promise<MatchSummaryResponseDto>;
}
export interface UpsertMyAttendance {
  upsertMyAttendance(
    ctx: GroupMembershipContext,
    matchId: number,
    dto: UpsertAttendanceDto,
  ): Promise<MatchSummaryResponseDto>;
}
export interface AdminSetAttendance {
  adminSetAttendance(
    ctx: GroupMembershipContext,
    matchId: number,
    targetUserId: number,
    dto: AdminSetAttendanceDto,
  ): Promise<MatchSummaryResponseDto>;
}
export interface ClaimGoalkeeperSlot {
  claimGoalkeeperSlot(
    ctx: GroupMembershipContext,
    matchId: number,
    slot: 1 | 2,
  ): Promise<MatchSummaryResponseDto>;
}
export interface ReleaseGoalkeeperSlot {
  releaseGoalkeeperSlot(
    ctx: GroupMembershipContext,
    matchId: number,
    slot: 1 | 2,
  ): Promise<MatchSummaryResponseDto>;
}
export interface ListMatchAttendances {
  listMatchAttendances(
    ctx: GroupMembershipContext,
    matchId: number,
  ): Promise<AttendanceAdminItemResponseDto[]>;
}
