import { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CalendarDays, Trophy, LogOut, User, Award, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import type { Locale } from '../i18n';

export function Header() {
  const { user, stats, logout } = useAuth();
  const { t, locale, setLocale, locales, labels } = useI18n();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const done = stats?.labsCompleted ?? 0;
  const progress = Math.min(100, (done / 365) * 100);
  const totalXp = stats?.totalXp ?? 0;
  const gradeLabel = stats?.grade ? t(stats.grade.labelKey) : '—';

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800 bg-cq-dark/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6">
        {/* Top row: logo + controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="font-display text-xl font-bold tracking-tight text-emerald-400 shrink-0"
            >
              {t('app.name')}
            </Link>
            <span className="hidden text-xs text-slate-500 sm:inline truncate">
              {t('app.baseline')}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Language switcher – buttons like Geek Advent */}
            <div className="flex rounded-lg border border-slate-700 bg-slate-900/60 overflow-hidden">
              {locales.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLocale(l as Locale)}
                  className={`px-2.5 py-1.5 text-xs font-medium transition ${
                    locale === l
                      ? 'bg-emerald-600/30 text-emerald-300'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                  aria-pressed={locale === l}
                >
                  {labels[l].slice(0, 2).toUpperCase()}
                </button>
              ))}
            </div>

            {/* XP badge */}
            {user && (
              <div className="hidden xs:flex items-center gap-1.5 rounded-lg border border-amber-700/40 bg-amber-950/40 px-2.5 py-1.5">
                <span className="text-amber-400 text-sm">⚡</span>
                <span className="font-mono text-sm font-semibold text-amber-300">
                  {totalXp.toLocaleString()}
                </span>
                <span className="text-[10px] uppercase tracking-wide text-amber-500/80">XP</span>
              </div>
            )}

            {/* User menu */}
            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900/60 p-0.5 pr-2 hover:border-slate-600 transition"
                  aria-expanded={menuOpen}
                  aria-haspopup="true"
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt=""
                      className="h-8 w-8 rounded-full bg-slate-700 object-cover"
                      width={32}
                      height={32}
                    />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-700/50 text-sm font-bold text-violet-100">
                      {user.pseudo.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-slate-400 transition ${menuOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-56 origin-top-right rounded-xl border border-slate-700 bg-slate-900 shadow-xl shadow-black/40 z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-800">
                      <p className="font-medium text-slate-100 truncate">{user.pseudo}</p>
                      <p className="text-xs text-slate-500 truncate">@{user.pseudo.toLowerCase()}</p>
                    </div>
                    <div className="py-1">
                      <Link
                        to="/profile"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-200 hover:bg-slate-800 transition"
                      >
                        <User className="h-4 w-4 text-slate-400" />
                        {t('nav.profile')}
                      </Link>
                      <Link
                        to="/certificate"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-200 hover:bg-slate-800 transition"
                      >
                        <Award className="h-4 w-4 text-slate-400" />
                        {t('nav.certificate') || 'Certificate'}
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          logout();
                        }}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-slate-200 hover:bg-slate-800 transition"
                      >
                        <LogOut className="h-4 w-4 text-slate-400" />
                        {t('nav.logout')}
                      </button>
                    </div>
                  </div>
                )}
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

        {/* Progress + nav */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1 max-w-md">
            <div className="mb-1 flex justify-between text-xs text-slate-400">
              <span className="truncate">{t('app.questsCompleted', { done })}</span>
              <span className="shrink-0 ml-2">{Math.round(progress)}%</span>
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

          <nav
            className="flex gap-1 rounded-lg border border-slate-700 bg-slate-900/50 p-1"
            aria-label={t('nav.main')}
          >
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
      <span className="hidden xs:inline sm:inline">{children}</span>
    </Link>
  );
}
