/**
 * Takes Goleiro 1/2 for the requester (marks them as going; keeps their guests).
 * The partial unique index decides races; the loser gets 409 naming the holder.
 */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { MatchSummaryResponseDto } from '../dto/match-summary-response.dto';
import { Attendance } from '../entities/attendance.entity';
import { Match } from '../entities/match.entity';
import { assertCanChange, loadGroupMatch } from '../helpers/match-access';
import { saveGoalkeeperSlot } from './goalkeeper-slot.helper';
import { BuildMatchSummaryUseCase } from './build-match-summary.usecase';
import { ClaimGoalkeeperSlot } from './interfaces';

@Injectable()
export class ClaimGoalkeeperSlotUseCase implements ClaimGoalkeeperSlot {
  constructor(
    @InjectRepository(Match)
    private readonly matchRepository: Repository<Match>,
    @InjectRepository(Attendance)
    private readonly attendanceRepository: Repository<Attendance>,
    private readonly buildSummary: BuildMatchSummaryUseCase,
  ) {}

  async claimGoalkeeperSlot(
    ctx: GroupMembershipContext,
    matchId: number,
    slot: 1 | 2,
  ): Promise<MatchSummaryResponseDto> {
    const match = await loadGroupMatch(
      this.matchRepository,
      ctx.groupId,
      matchId,
    );
    assertCanChange(match, ctx.role);
    await saveGoalkeeperSlot(
      this.attendanceRepository,
      matchId,
      ctx.userId,
      slot,
      null,
    );
    return this.buildSummary.buildMatchSummary(ctx, match);
  }
}
