/** Releases Goleiro 1/2. The holder (within the deadline) or an admin (until kickoff) may do it. */
import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { MatchSummaryResponseDto } from '../dto/match-summary-response.dto';
import { Attendance } from '../entities/attendance.entity';
import { Match } from '../entities/match.entity';
import { assertCanChange, loadGroupMatch } from '../helpers/match-access';
import { BuildMatchSummaryUseCase } from './build-match-summary.usecase';
import { ReleaseGoalkeeperSlot } from './interfaces';

@Injectable()
export class ReleaseGoalkeeperSlotUseCase implements ReleaseGoalkeeperSlot {
  constructor(
    @InjectRepository(Match)
    private readonly matchRepository: Repository<Match>,
    @InjectRepository(Attendance)
    private readonly attendanceRepository: Repository<Attendance>,
    private readonly buildSummary: BuildMatchSummaryUseCase,
  ) {}

  async releaseGoalkeeperSlot(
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

    const holder = await this.attendanceRepository.findOne({
      where: { matchId, goalkeeperSlot: slot },
    });
    if (holder) {
      if (holder.userId !== ctx.userId && ctx.role !== 'admin') {
        throw new ForbiddenException(
          'Apenas administradores podem liberar a vaga de outra pessoa',
        );
      }
      await this.attendanceRepository.update(
        { matchId, userId: holder.userId },
        {
          goalkeeperSlot: null,
          updatedByUserId: holder.userId === ctx.userId ? null : ctx.userId,
        },
      );
    }
    return this.buildSummary.buildMatchSummary(ctx, match);
  }
}
