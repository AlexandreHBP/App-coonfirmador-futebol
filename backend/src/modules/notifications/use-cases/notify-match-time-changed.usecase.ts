/** Tells every active member (except the author of the change) that the game time changed. */
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Group } from '@/modules/groups/entities/group.entity';
import { GroupMember } from '@/modules/groups/entities/group-member.entity';
import { Match } from '@/modules/matches/entities/match.entity';
import { NotificationDispatcher } from '../channels/notification-dispatcher';
import { NotificationType } from '../enums/notification-type.enum';
import { MatchTimeChangedPayload, NotifyMatchTimeChanged } from './interfaces';
import { formatInGroupTimezone } from './notification-message.helper';

@Injectable()
export class NotifyMatchTimeChangedUseCase implements NotifyMatchTimeChanged {
  private readonly logger = new Logger(NotifyMatchTimeChangedUseCase.name);

  constructor(
    @InjectRepository(Match)
    private readonly matchRepository: Repository<Match>,
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    @InjectRepository(GroupMember)
    private readonly memberRepository: Repository<GroupMember>,
    private readonly dispatcher: NotificationDispatcher,
  ) {}

  async notifyMatchTimeChanged(
    payload: MatchTimeChangedPayload,
  ): Promise<number> {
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
    const oldTime = formatInGroupTimezone(
      payload.oldScheduledAt,
      group.timezone,
    );
    const newTime = formatInGroupTimezone(
      payload.newScheduledAt,
      group.timezone,
    );

    await this.dispatcher.dispatch(
      recipients.map((m) => ({
        userId: m.userId,
        groupId: group.id,
        matchId: match.id,
        type: NotificationType.MATCH_TIME_CHANGED,
        title: 'Horário alterado',
        body: `Racha ${group.name}: horário alterado de ${oldTime} para ${newTime}.`,
        dedupeKey: `time:${match.id}:${payload.changeId}`,
      })),
    );
    this.logger.log(
      `Time change for match ${match.id}: ${recipients.length} notified`,
    );
    return recipients.length;
  }
}
