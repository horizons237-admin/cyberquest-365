import { Link, useLocation } from 'react-router-dom';
import { CalendarDays, Trophy, LogOut, Globe } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import type { Locale } from '../i18n';

export function Header() {
  const { user, stats, logout } = useAuth();
  const { t, locale, setLocale, locales, labels } = useI18n();
  const location = useLocation();

  const done = stats?.labsCompleted ?? 0;
  const progress = Math.min(100, (done / 365) * 100);
  const gradeLabel = stats?.grade ? t(stats.grade.labelKey) : '—';

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800 bg-cq-dark/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link to="/" className="font-display text-xl font-bold tracking-tight text-emerald-400">
              {t('app.name')}
            </Link>
            <span className="hidden text-xs text-slate-500 sm:inline">{t('app.baseline')}</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/60 px-2 py-1">
              <Globe className="h-3.5 w-3.5 text-slate-400" aria-hidden />
              <label htmlFor="locale-select" className="sr-only">
                {t('nav.language')}
              </label>
              <select
                id="locale-select"
                value={locale}
                onChange={(e) => setLocale(e.target.value as Locale)}
                className="bg-transparent text-xs text-slate-200 focus:outline-none"
              >
                {locales.map((l) => (
                  <option key={l} value={l} className="bg-slate-900">
                    {labels[l]}
                  </option>
                ))}
              </select>
            </div>

            {user ? (
              <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/60 px-1.5 py-1">
                <Link
                  to="/profile"
                  className="flex items-center gap-2 rounded-md px-1.5 py-0.5 hover:bg-slate-800"
                  title={t('nav.profile')}
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt=""
                      className="h-7 w-7 rounded-full bg-slate-700"
                      width={28}
                      height={28}
                    />
                  ) : (
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-700/40 text-xs font-bold text-emerald-200">
                      {user.pseudo.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="hidden text-left sm:block">
                    <div className="text-xs font-medium text-slate-100">{user.pseudo}</div>
                    <div className="text-[10px] text-slate-400">
                      {stats?.totalXp ?? 0} XP · {gradeLabel}
                    </div>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                  aria-label={t('nav.logout')}
                  title={t('nav.logout')}
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link
                  to="/login"
                  className="rounded-lg px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-500"
                >
                  {t('nav.register')}
                </Link>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-[200px] flex-1">
            <div className="mb-1 flex justify-between text-xs text-slate-400">
              <span>{t('app.questsCompleted', { done })}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-slate-800"
              role="progressbar"
              aria-valuenow={done}
              aria-valuemin={0}
              aria-valuemax={365}
              aria-label={t('app.questsCompleted', { done })}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-700 to-emerald-400 transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <nav className="flex gap-1 rounded-lg border border-slate-700 bg-slate-900/50 p-1" aria-label={t('nav.main')}>
            <NavTab to="/" active={location.pathname === '/'} icon={<CalendarDays className="h-4 w-4" />}>
              {t('nav.calendar')}
            </NavTab>
            <NavTab
              to="/leaderboard"
              active={location.pathname.startsWith('/leaderboard')}
              icon={<Trophy className="h-4 w-4" />}
            >
              {t('nav.leaderboard')}
            </NavTab>
          </nav>
        </div>
      </div>
    </header>
  );
}

function NavTab({
  to,
  active,
  icon,
  children,
}: {
  to: string;
  active: boolean;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${
        active
          ? 'bg-emerald-600/20 text-emerald-300'
          : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
      }`}
      aria-current={active ? 'page' : undefined}
    >
      {icon}
      {children}
    </Link>
  );
}
