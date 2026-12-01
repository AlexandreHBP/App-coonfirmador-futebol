/**
 * Enqueues notification jobs on the 'notifications' queue. Call AFTER the DB transaction
 * commits, so the worker never reads stale data. The HTTP request does not wait for delivery.
 */
import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { type Queue } from 'bull';
import {
  EnqueueMatchCancelled,
  EnqueueMatchTimeChanged,
  MatchCancelledPayload,
  MatchTimeChangedPayload,
} from './interfaces';

export const JOB_MATCH_REMINDER = 'match.reminder';
export const JOB_MATCH_TIME_CHANGED = 'match.time-changed';
export const JOB_MATCH_CANCELLED = 'match.cancelled';

@Injectable()
export class EnqueueMatchNotificationUseCase
  implements EnqueueMatchTimeChanged, EnqueueMatchCancelled
{
  private readonly logger = new Logger(EnqueueMatchNotificationUseCase.name);

  constructor(@InjectQueue('notifications') private readonly queue: Queue) {}

  async enqueueTimeChanged(
    payload: Omit<MatchTimeChangedPayload, 'changeId'>,
  ): Promise<void> {
    const changeId = Date.now();
    await this.add(
      JOB_MATCH_TIME_CHANGED,
      `time:${payload.matchId}:${changeId}`,
      {
        ...payload,
        changeId,
      },
    );
  }

  async enqueueCancelled(
    payload: Omit<MatchCancelledPayload, 'changeId'>,
  ): Promise<void> {
    const changeId = Date.now();
    await this.add(
      JOB_MATCH_CANCELLED,
      `cancel:${payload.matchId}:${changeId}`,
      {
        ...payload,
        changeId,
      },
    );
  }

  private async add(name: string, jobId: string, data: object): Promise<void> {
    try {
      await this.queue.add(name, data, { jobId });
    } catch (error) {
      // notification failure must never break the user's action
      this.logger.error(`Could not enqueue ${name}`, (error as Error).stack);
    }
  }
}
