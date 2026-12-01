export type NotificationType =
  | "match_reminder"
  | "match_time_changed"
  | "match_cancelled";

export interface AppNotification {
  id: number;
  groupId: number;
  matchId: number | null;
  type: NotificationType;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationsPage {
  items: AppNotification[];
  total: number;
  page: number;
  limit: number;
  unreadCount: number;
}
