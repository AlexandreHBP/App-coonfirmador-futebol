/**
 * Every minute: finds matches whose reminder is due, enqueues one 'match.reminder' job per
 * match (deterministic jobId) and ONLY THEN marks reminder_sent_at. If Redis fails the
 * match stays unmarked and the next sweep retries; a crash between enqueue and mark just
 * re-adds the same jobId and the notification dedupe_key keeps delivery idempotent.
 */
import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { type Queue } from 'bull';
import { DataSource } from 'typeorm';
import { Cron } from '@/common/decorators/cron.decorator';
import dayjs from '@/common/utils/dayjs';
import { JOB_MATCH_REMINDER } from '../use-cases/enqueue-match-notification.usecase';

interface DueReminder {
  id: number;
  reminder_at: Date;
}

@Injectable()
export class MatchRemindersScheduler {
  private readonly logger = new Logger(MatchRemindersScheduler.name);

  constructor(
    private readonly dataSource: DataSource,
    @InjectQueue('notifications') private readonly queue: Queue,
  ) {}

  @Cron('* * * * *', { name: 'match-reminders-sweep', timezone: 'UTC' })
  async sweepReminders(): Promise<void> {
    const due = await this.findDueReminders();
    let enqueued = 0;
    for (const { id, reminder_at } of due) {
      try {
        await this.queue.add(
          JOB_MATCH_REMINDER,
          { matchId: id },
          { jobId: `reminder:${id}:${dayjs.utc(reminder_at).valueOf()}` },
        );
        await this.markSent(id);
        enqueued += 1;
      } catch (error) {
        this.logger.error(
          `Reminder for match ${id} not enqueued; will retry on next sweep`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    }
    if (enqueued)
      this.logger.log(`Reminders enqueued for ${enqueued} match(es)`);
  }

  private async findDueReminders(): Promise<DueReminder[]> {
    const rows: unknown = await this.dataSource.query(
      `SELECT id, reminder_at FROM matches
        WHERE status = 'scheduled' AND reminder_at <= now() AND reminder_sent_at IS NULL
          AND response_deadline_at > now()`,
    );
    return rows as DueReminder[];
  }

  private async markSent(matchId: number): Promise<void> {
    await this.dataSource.query(
      'UPDATE matches SET reminder_sent_at = now() WHERE id = $1 AND reminder_sent_at IS NULL',
      [matchId],
    );
  }
}
