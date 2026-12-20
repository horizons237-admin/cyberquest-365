import { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useNotifications } from '../hooks/useNotifications';
import { useI18n } from '../context/I18nContext';

export function NotificationBell({ enabled }: { enabled: boolean }) {
  const { t } = useI18n();
  const { items, unreadCount, markRead, markAllRead } = useNotifications(enabled);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  if (!enabled) return null;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-cq-panel text-slate-200 transition-colors hover:border-slate-700"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('notifications.title')}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-slate-800 bg-cq-panel shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
            <p className="text-sm font-semibold text-slate-100">{t('notifications.title')}</p>
            {unreadCount > 0 && (
              <button
                onClick={() => void markAllRead()}
                className="text-xs text-emerald-400 hover:text-emerald-300"
              >
                {t('notifications.markAllRead')}
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-slate-400">
                {t('notifications.empty')}
              </p>
            ) : (
              items.map((n) => {
                const content = (
                  <div
                    className={`border-b border-slate-800 px-4 py-3 last:border-b-0 ${
                      n.read ? '' : 'bg-slate-800/50'
                    }`}
                  >
                    <p className="text-sm font-medium text-slate-100">{n.title}</p>
                    <p className="mt-0.5 text-xs text-slate-400">{n.body}</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                );
                return n.url ? (
                  <Link
                    key={n.id}
                    to={n.url}
                    onClick={() => {
                      if (!n.read) void markRead(n.id);
                      setOpen(false);
                    }}
                    className="block hover:bg-slate-900"
                    role="menuitem"
                  >
                    {content}
                  </Link>
                ) : (
                  <button
                    key={n.id}
                    onClick={() => !n.read && void markRead(n.id)}
                    className="block w-full text-left hover:bg-slate-900"
                    role="menuitem"
                  >
                    {content}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
