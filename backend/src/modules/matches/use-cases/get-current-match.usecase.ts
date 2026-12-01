/** Active (scheduled) match of the group with summary; { match: null } when none. */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { MatchSummaryResponseDto } from '../dto/match-summary-response.dto';
import { Match } from '../entities/match.entity';
import { MatchStatus } from '../enums/match-status.enum';
import { BuildMatchSummaryUseCase } from './build-match-summary.usecase';
import { GetCurrentMatch } from './interfaces';

@Injectable()
export class GetCurrentMatchUseCase implements GetCurrentMatch {
  constructor(
    @InjectRepository(Match)
    private readonly matchRepository: Repository<Match>,
    private readonly buildSummary: BuildMatchSummaryUseCase,
  ) {}

  async getCurrentMatch(
    ctx: GroupMembershipContext,
  ): Promise<MatchSummaryResponseDto> {
    const match = await this.matchRepository.findOne({
      where: { groupId: ctx.groupId, status: MatchStatus.SCHEDULED },
    });
    return this.buildSummary.buildMatchSummary(ctx, match);
  }
}
