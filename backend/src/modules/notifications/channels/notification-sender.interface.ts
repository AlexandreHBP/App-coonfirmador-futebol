/**
 * Port for delivering notifications (Strategy + Dependency Inversion).
 * v1 ships InAppNotificationSender. Web push / WhatsApp / e-mail senders only need to
 * implement this interface and be enabled through NOTIFICATION_CHANNELS.
 */
import { NotificationChannel } from '../enums/notification-channel.enum';
import { NotificationType } from '../enums/notification-type.enum';

export interface OutgoingNotification {
  userId: number;
  groupId: number;
  matchId: number | null;
  type: NotificationType;
  title: string;
  body: string;
  /** unique per (user, event); makes retries idempotent */
  dedupeKey: string;
}

export interface NotificationSender {
  readonly channel: NotificationChannel;
  send(batch: OutgoingNotification[]): Promise<void>;
}

export const NOTIFICATION_SENDERS = Symbol('NOTIFICATION_SENDERS');
