import { useState } from "react";
import { Link } from "react-router";
import { useNotifications } from "@/hooks/useNotifications";
import { formatRelative } from "@/utils/date.utils";

export function NotificationsDropdown() {
  const { items, unreadCount, refetch, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`Avisos${unreadCount ? ` (${unreadCount} não lidos)` : ""}`}
        onClick={() => {
          setOpen((o) => !o);
          if (!open) void refetch();
        }}
        className="relative flex size-11 items-center justify-center rounded-full text-xl hover:bg-gray-100"
      >
        <span aria-hidden>🔔</span>
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 min-w-5 rounded-full bg-error-500 px-1 text-center text-xs font-semibold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-gray-200 bg-white p-3 shadow-lg">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold">Avisos</span>
            {unreadCount > 0 && (
              <button type="button" className="text-xs text-brand-600" onClick={() => void markAllRead()}>
                Marcar tudo como lido
              </button>
            )}
          </div>
          {items.length === 0 && <p className="py-4 text-center text-sm text-gray-500">Nenhum aviso.</p>}
          <ul className="max-h-72 divide-y divide-gray-100 overflow-y-auto">
            {items.slice(0, 5).map((n) => (
              <li key={n.id} className="py-2">
                <Link to={`/grupos/${n.groupId}`} onClick={() => setOpen(false)} className="block">
                  <p className={`text-sm ${n.readAt ? "text-gray-600" : "font-semibold text-gray-900"}`}>{n.title}</p>
                  <p className="text-xs text-gray-500">{n.body}</p>
                  <p className="mt-0.5 text-xs text-gray-400">{formatRelative(n.createdAt)}</p>
                </Link>
              </li>
            ))}
          </ul>
          <Link to="/avisos" onClick={() => setOpen(false)} className="mt-2 block text-center text-sm font-medium text-brand-600">
            Ver todos
          </Link>
        </div>
      )}
    </div>
  );
}
