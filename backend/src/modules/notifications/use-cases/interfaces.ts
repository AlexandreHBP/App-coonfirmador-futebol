/** Segregated contracts of the notifications use-cases. */
import { AuthenticatedUser } from '@/common/types/authenticated-user';
import {
  ListNotificationsQueryDto,
  NotificationListResponseDto,
} from '../dto/notification.dto';

export interface MatchTimeChangedPayload {
  matchId: number;
  oldScheduledAt: string;
  newScheduledAt: string;
  actorUserId: number;
  /** unique per change; used in jobId and dedupe_key */
  changeId: number;
}

export interface MatchCancelledPayload {
  matchId: number;
  actorUserId: number;
  changeId: number;
}

export interface MatchReminderPayload {
  matchId: number;
}

export interface EnqueueMatchTimeChanged {
  enqueueTimeChanged(
    payload: Omit<MatchTimeChangedPayload, 'changeId'>,
  ): Promise<void>;
}
export interface EnqueueMatchCancelled {
  enqueueCancelled(
    payload: Omit<MatchCancelledPayload, 'changeId'>,
  ): Promise<void>;
}
export interface NotifyPendingMembers {
  notifyPendingMembers(matchId: number): Promise<number>;
}
export interface NotifyMatchTimeChanged {
  notifyMatchTimeChanged(payload: MatchTimeChangedPayload): Promise<number>;
}
export interface NotifyMatchCancelled {
  notifyMatchCancelled(payload: MatchCancelledPayload): Promise<number>;
}
export interface ListMyNotifications {
  listMyNotifications(
    user: AuthenticatedUser,
    query: ListNotificationsQueryDto,
  ): Promise<NotificationListResponseDto>;
}
export interface MarkNotificationRead {
  markNotificationRead(user: AuthenticatedUser, id: number): Promise<void>;
}
export interface MarkAllNotificationsRead {
  markAllNotificationsRead(user: AuthenticatedUser): Promise<void>;
}
