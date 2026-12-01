/** Worker for the 'notifications' queue (reminders, time changes, cancellations). */
import { Logger } from '@nestjs/common';
import { Process, Processor } from '@nestjs/bull';
import { type Job } from 'bull';
import {
  JOB_MATCH_CANCELLED,
  JOB_MATCH_REMINDER,
  JOB_MATCH_TIME_CHANGED,
} from '../use-cases/enqueue-match-notification.usecase';
import {
  MatchCancelledPayload,
  MatchReminderPayload,
  MatchTimeChangedPayload,
} from '../use-cases/interfaces';
import { NotifyMatchCancelledUseCase } from '../use-cases/notify-match-cancelled.usecase';
import { NotifyMatchTimeChangedUseCase } from '../use-cases/notify-match-time-changed.usecase';
import { NotifyPendingMembersUseCase } from '../use-cases/notify-pending-members.usecase';

@Processor('notifications')
export class NotificationsProcessor {
  private readonly logger = new Logger(NotificationsProcessor.name);

  constructor(
    private readonly notifyPendingMembers: NotifyPendingMembersUseCase,
    private readonly notifyTimeChanged: NotifyMatchTimeChangedUseCase,
    private readonly notifyCancelled: NotifyMatchCancelledUseCase,
  ) {}

  @Process(JOB_MATCH_REMINDER)
  async handleReminder(job: Job<MatchReminderPayload>): Promise<void> {
    this.logger.log(`Job ${job.id} (${job.name})`);
    await this.notifyPendingMembers.notifyPendingMembers(job.data.matchId);
  }

  @Process(JOB_MATCH_TIME_CHANGED)
  async handleTimeChanged(job: Job<MatchTimeChangedPayload>): Promise<void> {
    this.logger.log(`Job ${job.id} (${job.name})`);
    await this.notifyTimeChanged.notifyMatchTimeChanged(job.data);
  }

  @Process(JOB_MATCH_CANCELLED)
  async handleCancelled(job: Job<MatchCancelledPayload>): Promise<void> {
    this.logger.log(`Job ${job.id} (${job.name})`);
    await this.notifyCancelled.notifyMatchCancelled(job.data);
  }
}
