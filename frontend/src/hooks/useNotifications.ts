/** Contador de avisos não lidos + últimos avisos (polling 60s). */
import { useCallback, useEffect, useState } from "react";
import { NotificationService } from "@/services/notification.service";
import type { AppNotification } from "@/types/models/notification";

const POLL_MS = 60_000;

export function useNotifications(enabled = true) {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const refetch = useCallback(async () => {
    try {
      const page = await NotificationService.list({ page: 1, limit: 10 });
      setItems(page.items);
      setUnreadCount(page.unreadCount);
    } catch {
      /* silencioso: o sino não deve atrapalhar a tela */
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void refetch();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void refetch();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [enabled, refetch]);

  const markAllRead = useCallback(async () => {
    try {
      await NotificationService.markAllRead();
      setUnreadCount(0);
      setItems((prev) => prev.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })));
    } catch {
      await refetch(); // mantém a lista coerente com o servidor se a chamada falhar
    }
  }, [refetch]);

  return { items, unreadCount, refetch, markAllRead };
}
