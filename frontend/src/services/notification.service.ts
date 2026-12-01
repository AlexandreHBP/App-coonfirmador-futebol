import api from "./api";
import type { NotificationsPage } from "@/types/models/notification";

export const NotificationService = {
  async list(params: { unread?: boolean; page?: number; limit?: number } = {}): Promise<NotificationsPage> {
    const { data } = await api.get<NotificationsPage>("/v1/notifications", { params });
    return data;
  },
  async markRead(id: number): Promise<void> {
    await api.post(`/v1/notifications/${id}/read`);
  },
  async markAllRead(): Promise<void> {
    await api.post("/v1/notifications/read-all");
  },
};
