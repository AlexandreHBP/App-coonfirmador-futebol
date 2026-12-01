/** Fans a batch out to every enabled NotificationSender. */
import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  NOTIFICATION_SENDERS,
  NotificationSender,
  OutgoingNotification,
} from './notification-sender.interface';

@Injectable()
export class NotificationDispatcher {
  private readonly logger = new Logger(NotificationDispatcher.name);

  constructor(
    @Inject(NOTIFICATION_SENDERS)
    private readonly senders: NotificationSender[],
  ) {}

  async dispatch(batch: OutgoingNotification[]): Promise<void> {
    if (!batch.length) return;
    const results = await Promise.allSettled(
      this.senders.map((s) => s.send(batch)),
    );
    const failed = results.filter(
      (r): r is PromiseRejectedResult => r.status === 'rejected',
    );
    failed.forEach((r) =>
      this.logger.error(
        'Notification sender failed',
        (r.reason as Error)?.stack,
      ),
    );
    // in-app is the source of truth; if every sender failed, let Bull retry the job
    if (failed.length === results.length) throw failed[0].reason;
  }
}
