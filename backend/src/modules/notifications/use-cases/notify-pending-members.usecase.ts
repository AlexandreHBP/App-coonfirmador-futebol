/**
 * Reminder: notifies ACTIVE members of the group who have not answered the match yet.
 * dedupe_key = reminder:<matchId>:<reminderAt> keeps retries idempotent.
 */
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Group } from '@/modules/groups/entities/group.entity';
import { GroupMember } from '@/modules/groups/entities/group-member.entity';
import { Attendance } from '@/modules/matches/entities/attendance.entity';
import { Match } from '@/modules/matches/entities/match.entity';
import { MatchStatus } from '@/modules/matches/enums/match-status.enum';
import dayjs from '@/common/utils/dayjs';
import { NotificationDispatcher } from '../channels/notification-dispatcher';
import { NotificationType } from '../enums/notification-type.enum';
import { NotifyPendingMembers } from './interfaces';
import { formatInGroupTimezone } from './notification-message.helper';

@Injectable()
export class NotifyPendingMembersUseCase implements NotifyPendingMembers {
  private readonly logger = new Logger(NotifyPendingMembersUseCase.name);

  constructor(
    @InjectRepository(Match)
    private readonly matchRepository: Repository<Match>,
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    @InjectRepository(GroupMember)
    private readonly memberRepository: Repository<GroupMember>,
    @InjectRepository(Attendance)
    private readonly attendanceRepository: Repository<Attendance>,
    private readonly dispatcher: NotificationDispatcher,
  ) {}

  async notifyPendingMembers(matchId: number): Promise<number> {
    const match = await this.matchRepository.findOne({
      where: { id: matchId },
    });
    if (!match || match.status !== MatchStatus.SCHEDULED || !match.reminderAt)
      return 0;
    const group = await this.groupRepository.findOne({
      where: { id: match.groupId },
    });
    if (!group) return 0;

    const [members, answers] = await Promise.all([
      this.memberRepository.find({ where: { groupId: match.groupId } }),
      this.attendanceRepository.find({ where: { matchId } }),
    ]);
    const answered = new Set(answers.map((a) => a.userId));
    const pending = members.filter((m) => !answered.has(m.userId));

    const when = formatInGroupTimezone(match.scheduledAt, group.timezone);
    const deadline = formatInGroupTimezone(
      match.responseDeadlineAt,
      group.timezone,
    );
    const reminderKey = dayjs.utc(match.reminderAt).valueOf();
    await this.dispatcher.dispatch(
      pending.map((m) => ({
        userId: m.userId,
        groupId: group.id,
        matchId,
        type: NotificationType.MATCH_REMINDER,
        title: 'Confirme sua presença',
        body: `Racha ${group.name}: você ainda não respondeu para o jogo de ${when}. Prazo até ${deadline}.`,
        dedupeKey: `reminder:${matchId}:${reminderKey}`,
      })),
    );
    this.logger.log(
      `Reminder for match ${matchId}: ${pending.length} pending member(s)`,
    );
    return pending.length;
  }
}
