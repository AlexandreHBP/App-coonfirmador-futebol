/**
 * Player (or admin for themselves) answers "vou jogar"/"não vou" + guests.
 * Window: player until the response deadline; admin until kickoff. "not_going" clears guests
 * and the goalkeeper slot. Returns the fresh summary.
 */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { UpsertAttendanceDto } from '../dto/attendance.dto';
import { MatchSummaryResponseDto } from '../dto/match-summary-response.dto';
import { Attendance } from '../entities/attendance.entity';
import { Match } from '../entities/match.entity';
import { AttendanceStatus } from '../enums/attendance-status.enum';
import { assertCanChange, loadGroupMatch } from '../helpers/match-access';
import { BuildMatchSummaryUseCase } from './build-match-summary.usecase';
import { UpsertMyAttendance } from './interfaces';

@Injectable()
export class UpsertMyAttendanceUseCase implements UpsertMyAttendance {
  constructor(
    @InjectRepository(Match)
    private readonly matchRepository: Repository<Match>,
    @InjectRepository(Attendance)
    private readonly attendanceRepository: Repository<Attendance>,
    private readonly buildSummary: BuildMatchSummaryUseCase,
  ) {}

  async upsertMyAttendance(
    ctx: GroupMembershipContext,
    matchId: number,
    dto: UpsertAttendanceDto,
  ): Promise<MatchSummaryResponseDto> {
    const match = await loadGroupMatch(
      this.matchRepository,
      ctx.groupId,
      matchId,
    );
    assertCanChange(match, ctx.role);

    const going = dto.status === AttendanceStatus.GOING;
    await this.attendanceRepository.upsert(
      {
        matchId,
        userId: ctx.userId,
        status: dto.status,
        guestsCount: going ? dto.guestsCount : 0,
        updatedByUserId: null,
        ...(going ? {} : { goalkeeperSlot: null }),
      },
      ['matchId', 'userId'],
    );
    return this.buildSummary.buildMatchSummary(ctx, match);
  }
}
