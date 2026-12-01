/**
 * Admin adjusts time/place/deadline/reminder until kickoff. When scheduled_at changes:
 *  - deadline/reminder follow the same shift unless sent explicitly
 *  - after commit, a 'match.time-changed' job is enqueued (everyone is notified but the author)
 * A future reminder_at that changed reopens the reminder (reminder_sent_at = NULL).
 */
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import dayjs from '@/common/utils/dayjs';
import { GroupMembershipContext } from '@/common/types/group-membership-context';
import { Group } from '@/modules/groups/entities/group.entity';
import { EnqueueMatchNotificationUseCase } from '@/modules/notifications/use-cases/enqueue-match-notification.usecase';
import { UpdateMatchDto } from '../dto/create-match.dto';
import { MatchResponseDto } from '../dto/match-response.dto';
import { Match } from '../entities/match.entity';
import { assertCanChange, loadGroupMatch } from '../helpers/match-access';
import { assertTimesOrder } from './match-times.helper';
import { UpdateMatch } from './interfaces';

@Injectable()
export class UpdateMatchUseCase implements UpdateMatch {
  constructor(
    @InjectRepository(Match)
    private readonly matchRepository: Repository<Match>,
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    private readonly enqueueNotification: EnqueueMatchNotificationUseCase,
  ) {}

  async updateMatch(
    ctx: GroupMembershipContext,
    matchId: number,
    dto: UpdateMatchDto,
  ): Promise<MatchResponseDto> {
    const match = await loadGroupMatch(
      this.matchRepository,
      ctx.groupId,
      matchId,
    );
    assertCanChange(match, 'admin');
    const group = await this.groupRepository.findOne({
      where: { id: ctx.groupId },
    });
    if (!group) throw new NotFoundException('Grupo não encontrado');

    const oldScheduledAt = dayjs.utc(match.scheduledAt);
    const oldReminderAt = match.reminderAt ? dayjs.utc(match.reminderAt) : null;
    const now = dayjs.utc();
    const scheduledAt = dto.scheduledAt
      ? dayjs.utc(dto.scheduledAt)
      : oldScheduledAt;
    const timeChanged = !scheduledAt.isSame(oldScheduledAt);
    if (timeChanged && !scheduledAt.isAfter(now)) {
      throw new BadRequestException('O horário do jogo deve estar no futuro');
    }
    const shiftMs = scheduledAt.valueOf() - oldScheduledAt.valueOf();

    match.scheduledAt = scheduledAt.toDate();
    match.responseDeadlineAt = dto.responseDeadlineAt
      ? dayjs.utc(dto.responseDeadlineAt).toDate()
      : dayjs
          .utc(match.responseDeadlineAt)
          .add(shiftMs, 'millisecond')
          .toDate();
    if (dto.reminderAt === null) match.reminderAt = null;
    else if (dto.reminderAt)
      match.reminderAt = dayjs.utc(dto.reminderAt).toDate();
    else if (oldReminderAt)
      match.reminderAt = oldReminderAt.add(shiftMs, 'millisecond').toDate();
    if (dto.location !== undefined)
      match.location = dto.location?.trim() || null;
    assertTimesOrder(match);

    const newReminder = match.reminderAt ? dayjs.utc(match.reminderAt) : null;
    const reminderChanged =
      !newReminder !== !oldReminderAt ||
      (newReminder && oldReminderAt && !newReminder.isSame(oldReminderAt));
    if ((reminderChanged || timeChanged) && newReminder?.isAfter(now))
      match.reminderSentAt = null;

    const saved = await this.matchRepository.save(match);

    if (timeChanged) {
      await this.enqueueNotification.enqueueTimeChanged({
        matchId: saved.id,
        oldScheduledAt: oldScheduledAt.toISOString(),
        newScheduledAt: scheduledAt.toISOString(),
        actorUserId: ctx.userId,
      });
    }
    return MatchResponseDto.from(saved, group.timezone, ctx.role);
  }
}
