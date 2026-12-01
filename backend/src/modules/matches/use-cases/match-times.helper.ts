/**
 * Business rules for the three match times (all UTC):
 *   reminder_at < response_deadline_at <= scheduled_at
 * Defaults come from the group (deadline minutes before the game; reminder minutes before the deadline).
 */
import { BadRequestException } from '@nestjs/common';
import dayjs from '@/common/utils/dayjs';

export interface MatchTimes {
  scheduledAt: Date;
  responseDeadlineAt: Date;
  reminderAt: Date | null;
}

export function computeDefaultTimes(
  scheduledAt: dayjs.Dayjs,
  defaultDeadlineMinutes: number,
  defaultReminderMinutes: number,
  now = dayjs.utc(),
): MatchTimes {
  let deadline = scheduledAt.subtract(defaultDeadlineMinutes, 'minute');
  if (deadline.isBefore(now)) deadline = scheduledAt;
  const reminder = deadline.subtract(defaultReminderMinutes, 'minute');
  return {
    scheduledAt: scheduledAt.toDate(),
    responseDeadlineAt: deadline.toDate(),
    reminderAt: reminder.isAfter(now) ? reminder.toDate() : null,
  };
}

export function assertTimesOrder(times: MatchTimes): void {
  const scheduled = dayjs.utc(times.scheduledAt);
  const deadline = dayjs.utc(times.responseDeadlineAt);
  if (deadline.isAfter(scheduled)) {
    throw new BadRequestException(
      'O prazo de resposta deve ser até o horário do jogo',
    );
  }
  if (times.reminderAt && !dayjs.utc(times.reminderAt).isBefore(deadline)) {
    throw new BadRequestException(
      'O lembrete deve ser antes do prazo de resposta',
    );
  }
}
