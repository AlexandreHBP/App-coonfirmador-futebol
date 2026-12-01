/** Admin closes the game; it moves to the history. */
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { Group } from '@/modules/groups/entities/group.entity';
import { MatchResponseDto } from '../dto/match-response.dto';
import { Match } from '../entities/match.entity';
import { MatchStatus } from '../enums/match-status.enum';
import { loadGroupMatch } from '../helpers/match-access';
import { FinishMatch } from './interfaces';

@Injectable()
export class FinishMatchUseCase implements FinishMatch {
  constructor(
    @InjectRepository(Match)
    private readonly matchRepository: Repository<Match>,
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
  ) {}

  async finishMatch(
    ctx: GroupMembershipContext,
    matchId: number,
  ): Promise<MatchResponseDto> {
    const match = await loadGroupMatch(
      this.matchRepository,
      ctx.groupId,
      matchId,
    );
    if (match.status !== MatchStatus.SCHEDULED) {
      throw new ConflictException('Este jogo não está ativo');
    }
    match.status = MatchStatus.FINISHED;
    await this.matchRepository.save(match);
    const group = await this.groupRepository.findOne({
      where: { id: ctx.groupId },
    });
    if (!group) throw new NotFoundException('Grupo não encontrado');
    return MatchResponseDto.from(match, group.timezone, ctx.role);
  }
}
