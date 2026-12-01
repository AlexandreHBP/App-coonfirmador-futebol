/** Tells every active member (except the author) that the game was cancelled. */
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Group } from '@/modules/groups/entities/group.entity';
import { GroupMember } from '@/modules/groups/entities/group-member.entity';
import { Match } from '@/modules/matches/entities/match.entity';
import { NotificationDispatcher } from '../channels/notification-dispatcher';
import { NotificationType } from '../enums/notification-type.enum';
import { MatchCancelledPayload, NotifyMatchCancelled } from './interfaces';
import { formatInGroupTimezone } from './notification-message.helper';

@Injectable()
export class NotifyMatchCancelledUseCase implements NotifyMatchCancelled {
  private readonly logger = new Logger(NotifyMatchCancelledUseCase.name);

  constructor(
    @InjectRepository(Match)
    private readonly matchRepository: Repository<Match>,
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    @InjectRepository(GroupMember)
    private readonly memberRepository: Repository<GroupMember>,
    private readonly dispatcher: NotificationDispatcher,
  ) {}

  async notifyMatchCancelled(payload: MatchCancelledPayload): Promise<number> {
    const match = await this.matchRepository.findOne({
      where: { id: payload.matchId },
    });
    if (!match) return 0;
    const group = await this.groupRepository.findOne({
      where: { id: match.groupId },
    });
    if (!group) return 0;

    const members = await this.memberRepository.find({
      where: { groupId: group.id },
    });
    const recipients = members.filter((m) => m.userId !== payload.actorUserId);
    const when = formatInGroupTimezone(match.scheduledAt, group.timezone);

    await this.dispatcher.dispatch(
      recipients.map((m) => ({
        userId: m.userId,
        groupId: group.id,
        matchId: match.id,
        type: NotificationType.MATCH_CANCELLED,
        title: 'Jogo cancelado',
        body: `Racha ${group.name}: o jogo de ${when} foi cancelado.`,
        dedupeKey: `cancel:${match.id}:${payload.changeId}`,
      })),
    );
    this.logger.log(
      `Cancellation for match ${match.id}: ${recipients.length} notified`,
    );
    return recipients.length;
  }
}
