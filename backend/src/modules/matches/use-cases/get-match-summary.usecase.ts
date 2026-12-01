/** Summary of one match of the group (history detail). */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { MatchSummaryResponseDto } from '../dto/match-summary-response.dto';
import { Match } from '../entities/match.entity';
import { loadGroupMatch } from '../helpers/match-access';
import { BuildMatchSummaryUseCase } from './build-match-summary.usecase';
import { GetMatchSummary } from './interfaces';

@Injectable()
export class GetMatchSummaryUseCase implements GetMatchSummary {
  constructor(
    @InjectRepository(Match)
    private readonly matchRepository: Repository<Match>,
    private readonly buildSummary: BuildMatchSummaryUseCase,
  ) {}

  async getMatchSummary(
    ctx: GroupMembershipContext,
    matchId: number,
  ): Promise<MatchSummaryResponseDto> {
    const match = await loadGroupMatch(
      this.matchRepository,
      ctx.groupId,
      matchId,
    );
    return this.buildSummary.buildMatchSummary(ctx, match);
  }
}
