import { FormEvent, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { GradesLadder } from '../components/GradesLadder';
import * as api from '../api/client';
import type { GradeId } from '../types';

const TOTAL_LABS = 365;

export function ProfilePage() {
  const { user, stats, loading, refreshMe } = useAuth();
  const { t } = useI18n();
  const [pseudo, setPseudo] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (user?.pseudo) setPseudo(user.pseudo);
  }, [user?.pseudo]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-40 rounded-xl" />
        <div className="skeleton h-72 rounded-xl" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const totalXp = stats?.totalXp ?? 0;
  const labsDone = stats?.labsCompleted ?? 0;
  const gradeId = (stats?.grade?.id ?? 'novice') as GradeId;
  const avgScore = stats?.avgScore ?? null;
  const initial = user.pseudo.slice(0, 2).toUpperCase();

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    const next = pseudo.trim();
    if (next.length < 3 || next.length > 20 || !/^[a-zA-Z0-9._-]+$/.test(next)) {
      setErr(t('profile.pseudoHint'));
      return;
    }
    if (next === user!.pseudo) {
      setMsg(t('profile.saved'));
      return;
    }
    setBusy(true);
    try {
      await api.updateProfile({ pseudo: next });
      await refreshMe();
      setMsg(t('profile.saved'));
    } catch (error) {
      const key = (error as Error & { apiError?: { messageKey: string } })?.apiError?.messageKey;
      setErr(key ? t(key) : t('error.internal'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pb-8">
      <section className="rounded-2xl border border-slate-800 bg-cq-panel p-5 sm:p-6">
        <div className="mb-5 flex items-start gap-4">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt=""
              className="h-16 w-16 shrink-0 rounded-full bg-slate-700 object-cover ring-2 ring-slate-700"
              width={64}
              height={64}
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-violet-700/50 font-display text-xl font-bold text-violet-100 ring-2 ring-violet-600/40">
              {initial}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h1 className="font-display text-xl font-semibold text-slate-100 truncate sm:text-2xl">
              {user.pseudo}
            </h1>
            <p className="mt-0.5 text-sm text-slate-400 truncate">{user.email}</p>
            <p className="mt-0.5 text-sm text-slate-500 truncate">@{user.pseudo.toLowerCase()}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="rounded-xl bg-slate-900/90 px-2 py-3 text-center sm:px-3">
            <p className="font-mono text-lg font-semibold text-amber-400 sm:text-xl">
              {totalXp.toLocaleString()}
            </p>
            <p className="mt-0.5 text-[10px] uppercase tracking-wider text-slate-500 sm:text-[11px]">
              {t('profile.xp')}
            </p>
          </div>
          <div className="rounded-xl bg-slate-900/90 px-2 py-3 text-center sm:px-3">
            <p className="font-mono text-lg font-semibold text-slate-100 sm:text-xl">
              {labsDone}
              <span className="text-slate-600">/{TOTAL_LABS}</span>
            </p>
            <p className="mt-0.5 text-[10px] uppercase tracking-wider text-slate-500 sm:text-[11px]">
              {t('profile.labs')}
            </p>
          </div>
          <div className="rounded-xl bg-slate-900/90 px-2 py-3 text-center sm:px-3">
            <p className="font-mono text-lg font-semibold text-slate-100 sm:text-xl">
              {avgScore != null ? avgScore : '—'}
            </p>
            <p className="mt-0.5 text-[10px] uppercase tracking-wider text-slate-500 sm:text-[11px]">
              {t('profile.avgScore')}
            </p>
          </div>
        </div>

        {labsDone === 0 && (
          <p className="mt-4 rounded-lg border border-slate-700 bg-slate-900/40 px-3 py-2 text-sm text-slate-400">
            {t('profile.emptyProgress')}{' '}
            <Link to="/" className="text-emerald-400 hover:underline">
              {t('nav.calendar')}
            </Link>
          </p>
        )}

        <Link
          to="/certificate"
          className="mt-4 block rounded-xl border border-slate-700/80 bg-slate-900/40 px-4 py-3.5 text-center transition hover:border-emerald-600/50 hover:bg-emerald-950/20"
        >
          <span className="text-sm font-medium text-emerald-300">{t('profile.certificateCta')}</span>
        </Link>
      </section>

      <GradesLadder currentId={gradeId} totalXp={totalXp} />

      <section className="rounded-2xl border border-slate-800 bg-cq-panel p-5 sm:p-6">
        <h2 className="mb-4 text-xs font-semibold uppercase tracking-widest text-slate-500">
          {t('profile.settings')}
        </h2>
        <form onSubmit={onSave} className="space-y-3">
          {msg && (
            <div className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300" role="status">
              {msg}
            </div>
          )}
          {err && (
            <div className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300" role="alert">
              {err}
            </div>
          )}
          <div>
            <label htmlFor="pseudo" className="mb-1 block text-sm text-slate-400">
              {t('profile.pseudo')}
            </label>
            <input
              id="pseudo"
              value={pseudo}
              onChange={(e) => setPseudo(e.target.value)}
              maxLength={20}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
              autoComplete="username"
            />
            <p className="mt-1 text-xs text-slate-500">{t('profile.pseudoHint')}</p>
          </div>
          <div>
            <label className="mb-1 block text-sm text-slate-400">Email</label>
            <input
              value={user.email}
              disabled
              className="w-full cursor-not-allowed rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-slate-500"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-60"
          >
            {busy ? t('common.loading') : t('profile.save')}
          </button>
        </form>
      </section>

      {stats?.xpByCategory && Object.keys(stats.xpByCategory).length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-cq-panel p-4 sm:p-5">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-500">XP</h2>
          <ul className="space-y-2">
            {Object.entries(stats.xpByCategory)
              .sort((a, b) => b[1] - a[1])
              .map(([cat, xp]) => (
                <li key={cat} className="flex items-center justify-between text-sm">
                  <span className="text-slate-300">{t(`category.${cat}`)}</span>
                  <span className="font-mono text-slate-400">{xp.toLocaleString()}</span>
                </li>
              ))}
          </ul>
        </section>
      )}
    </div>
  );
}
