import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { GradesLadder } from '../components/GradesLadder';
import type { GradeId } from '../types';

const TOTAL_LABS = 365;

export function ProfilePage() {
  const { user, stats, loading } = useAuth();
  const { t } = useI18n();

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-32" />
        <div className="skeleton h-64" />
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

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="font-display text-2xl font-semibold text-slate-100">
        {t('profile.title')}
      </h1>

      <section className="rounded-xl border border-slate-800 bg-cq-panel p-5">
        <div className="mb-5 flex items-center gap-4">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt=""
              className="h-14 w-14 rounded-full bg-slate-700"
              width={56}
              height={56}
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-700/40 font-display text-xl font-bold text-emerald-200">
              {user.pseudo.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <p className="font-display text-lg font-semibold text-slate-100">{user.pseudo}</p>
            <p className="text-sm text-slate-500">{user.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-lg bg-slate-900/80 px-3 py-3 text-center">
            <p className="font-mono text-xl font-semibold text-amber-400">
              {totalXp.toLocaleString()}
            </p>
            <p className="text-[11px] uppercase tracking-wide text-slate-500">
              {t('profile.xp')}
            </p>
          </div>
          <div className="rounded-lg bg-slate-900/80 px-3 py-3 text-center">
            <p className="font-mono text-xl font-semibold text-slate-100">
              {labsDone}
              <span className="text-slate-600">/{TOTAL_LABS}</span>
            </p>
            <p className="text-[11px] uppercase tracking-wide text-slate-500">
              {t('profile.labs')}
            </p>
          </div>
          <div className="rounded-lg bg-slate-900/80 px-3 py-3 text-center">
            <p className="font-mono text-xl font-semibold text-slate-100">
              {avgScore != null ? avgScore : '—'}
            </p>
            <p className="text-[11px] uppercase tracking-wide text-slate-500">
              {t('profile.avgScore')}
            </p>
          </div>
        </div>

        <Link
          to="/certificate"
          className="mt-4 block rounded-lg border border-slate-700 bg-slate-900/50 px-4 py-3 text-center transition hover:border-emerald-600/50 hover:bg-emerald-950/20"
        >
          <p className="text-sm font-medium text-emerald-300">{t('profile.certificateCta')}</p>
          <p className="mt-1 text-xs text-slate-500">{t('profile.certificateHint')}</p>
        </Link>
      </section>

      <GradesLadder currentId={gradeId} totalXp={totalXp} />

      {stats?.xpByCategory && Object.keys(stats.xpByCategory).length > 0 && (
        <section className="rounded-xl border border-slate-800 bg-cq-panel p-4">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
            XP
          </h2>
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
