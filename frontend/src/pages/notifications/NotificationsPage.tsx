import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Alert, Button, Card, PageSpinner } from "@/components/common";
import { NotificationService } from "@/services/notification.service";
import { formatRelative } from "@/utils/date.utils";
import { getErrorMessage } from "@/utils/error.utils";
import type { AppNotification } from "@/types/models/notification";

export default function NotificationsPage() {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const page = await NotificationService.list({ page: 1, limit: 50 });
      setItems(page.items);
      setUnread(page.unreadCount);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const markAll = async () => {
    setError("");
    try {
      await NotificationService.markAllRead();
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const open = async (n: AppNotification) => {
    if (!n.readAt) {
      await NotificationService.markRead(n.id).catch(() => undefined);
      void load();
    }
  };

  if (loading) return <PageSpinner />;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Avisos</h1>
        {unread > 0 && <Button size="sm" variant="secondary" onClick={markAll}>Marcar tudo como lido</Button>}
      </div>
      {error && <Alert tone="error">{error}</Alert>}
      {!error && items.length === 0 && <Card className="text-center text-sm text-gray-500">Nenhum aviso por enquanto.</Card>}
      {items.map((n) => (
        <Link key={n.id} to={`/grupos/${n.groupId}`} onClick={() => void open(n)} className="block">
          <Card className={n.readAt ? "" : "border-brand-300 bg-brand-25"}>
            <p className={`text-sm ${n.readAt ? "text-gray-700" : "font-semibold text-gray-900"}`}>{n.title}</p>
            <p className="mt-0.5 text-sm text-gray-600">{n.body}</p>
            <p className="mt-1 text-xs text-gray-400">{formatRelative(n.createdAt)}</p>
          </Card>
        </Link>
      ))}
    </div>
  );
}
