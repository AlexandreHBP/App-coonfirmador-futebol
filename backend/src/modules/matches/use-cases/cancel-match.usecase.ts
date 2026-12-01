/** Admin cancels the game; members are notified (job enqueued after the update). */
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { Group } from '@/modules/groups/entities/group.entity';
import { EnqueueMatchNotificationUseCase } from '@/modules/notifications/use-cases/enqueue-match-notification.usecase';
import { MatchResponseDto } from '../dto/match-response.dto';
import { Match } from '../entities/match.entity';
import { MatchStatus } from '../enums/match-status.enum';
import { loadGroupMatch } from '../helpers/match-access';
import { CancelMatch } from './interfaces';

@Injectable()
export class CancelMatchUseCase implements CancelMatch {
  constructor(
    @InjectRepository(Match)
    private readonly matchRepository: Repository<Match>,
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    private readonly enqueueNotification: EnqueueMatchNotificationUseCase,
  ) {}

  async cancelMatch(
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
    match.status = MatchStatus.CANCELLED;
    await this.matchRepository.save(match);
    await this.enqueueNotification.enqueueCancelled({
      matchId: match.id,
      actorUserId: ctx.userId,
    });

    const group = await this.groupRepository.findOne({
      where: { id: ctx.groupId },
    });
    if (!group) throw new NotFoundException('Grupo não encontrado');
    return MatchResponseDto.from(match, group.timezone, ctx.role);
  }
}
