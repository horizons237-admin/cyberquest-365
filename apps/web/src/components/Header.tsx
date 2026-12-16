import { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CalendarDays, Trophy, LogOut, User, Award, ChevronDown, Zap } from 'lucide-react';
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

  const navItems = [
    { to: '/', label: t('nav.calendar'), icon: CalendarDays },
    { to: '/leaderboard', label: t('nav.leaderboard'), icon: Trophy },
  ];

  const initials = (user?.pseudo ?? user?.email ?? '?')
    .slice(0, 2)
    .toUpperCase();

  const gradeLabel = stats?.grade ? t(stats.grade.labelKey) : '—';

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
              CyberQuest 365
            </Link>
            {user && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-slate-800/70 px-2.5 py-0.5 text-xs font-medium text-amber-300">
                <Zap className="h-3 w-3" />
                {totalXp.toLocaleString()} XP
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Language switcher */}
            <div className="flex items-center gap-1 rounded-lg border border-slate-700 p-0.5">
              {locales.map((l: Locale) => (
                <button
                  key={l}
                  onClick={() => setLocale(l)}
                  className={`rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                    locale === l
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  aria-pressed={locale === l}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>

            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/50 px-2 py-1.5 text-sm hover:border-slate-600"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-300">
                    {initials}
                  </span>
                  <span className="hidden min-w-0 max-w-[10rem] truncate sm:inline text-slate-200">
                    {user.pseudo ?? user.email}
                  </span>
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-xl"
                  >
                    <div className="border-b border-slate-800 px-4 py-3">
                      <p className="truncate text-sm font-semibold text-slate-100">
                        {user.pseudo ?? 'User'}
                      </p>
                      <p className="truncate text-xs text-slate-400">
                        @{user.pseudo ?? user.email?.split('@')[0]}
                      </p>
                      <p className="mt-1 text-xs text-emerald-400">{gradeLabel}</p>
                    </div>
                    <Link
                      to="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-200 hover:bg-slate-800"
                      role="menuitem"
                    >
                      <User className="h-4 w-4" />
                      {t('nav.profile')}
                    </Link>
                    <Link
                      to="/certificate"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-200 hover:bg-slate-800"
                      role="menuitem"
                    >
                      <Award className="h-4 w-4" />
                      {t('nav.certificate')}
                    </Link>
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        logout();
                      }}
                      className="flex w-full items-center gap-2 border-t border-slate-800 px-4 py-2.5 text-left text-sm text-rose-300 hover:bg-slate-800"
                      role="menuitem"
                    >
                      <LogOut className="h-4 w-4" />
                      {t('nav.logout')}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="rounded-lg bg-emerald-500 px-3 py-1.5 text-sm font-semibold text-slate-900 hover:bg-emerald-400"
              >
                {t('nav.login')}
              </Link>
            )}
          </div>
        </div>

        {/* Second row: nav + progress */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav className="flex items-center gap-1">
            {navItems.map(({ to, label, icon: Icon }) => {
              const active = location.pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              );
            })}
          </nav>

          {user && (
            <div className="flex min-w-0 items-center gap-3">
              <span className="hidden text-xs text-slate-400 sm:inline">
                {done} / 365
              </span>
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-800 sm:w-40">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
