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

  return (
    <div className="mx-auto max-w-2xl space-y-5 pb-8">
      {/* Profile card – matches Geek Advent layout */}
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
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-violet-700/50 font-display text-xl font-bold text-violet-100 ring-2 ring-violet-600/40">
              {initial}
              <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-[10px] text-white ring-2 ring-cq-panel">
                ✎
              </span>
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h1 className="font-display text-xl font-semibold text-slate-100 truncate sm:text-2xl">
              {user.pseudo}
            </h1>
            <p className="mt-0.5 text-sm text-slate-400 truncate">{user.email}</p>
            <p className="mt-0.5 text-sm text-slate-500 truncate">@{user.pseudo.toLowerCase()}</p>
            <p className="mt-1 text-xs text-slate-600">Signed in with Google</p>
          </div>
        </div>

        {/* Stats grid */}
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

        {/* Certificate CTA */}
        <Link
          to="/certificate"
          className="mt-4 block rounded-xl border border-slate-700/80 bg-slate-900/40 px-4 py-3.5 text-center transition hover:border-emerald-600/50 hover:bg-emerald-950/20"
        >
          <span className="text-sm font-medium text-emerald-300">
            {t('profile.certificateCta')}
          </span>
        </Link>
      </section>

      {/* Grades ladder */}
      <GradesLadder currentId={gradeId} totalXp={totalXp} />

      {/* XP by category (if any) */}
      {stats?.xpByCategory && Object.keys(stats.xpByCategory).length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-cq-panel p-4 sm:p-5">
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
