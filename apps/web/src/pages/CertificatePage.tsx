import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';

const UNLOCK_MIN = 100;
const TOTAL_LABS = 365;

export function CertificatePage() {
  const { user, stats, loading } = useAuth();
  const { t } = useI18n();
  const year = new Date().getUTCFullYear();

  if (loading) {
    return <div className="skeleton mx-auto h-96 max-w-2xl" />;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const labsDone = stats?.labsCompleted ?? 0;
  const totalXp = stats?.totalXp ?? 0;
  const avgScore = stats?.avgScore;
  const gradeLabel = stats?.grade ? t(stats.grade.labelKey) : t('grade.novice');
  const unlocked = labsDone >= UNLOCK_MIN;
  const progressPct = Math.min(100, Math.round((labsDone / TOTAL_LABS) * 100));

  function handlePrint() {
    window.print();
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="print:hidden">
        <Link to="/profile" className="inline-block text-sm text-emerald-400 hover:underline">
          ← {t('certificate.back')}
        </Link>

        <div className="mt-4">
          <h1 className="font-display text-2xl font-semibold text-slate-100">
            {t('certificate.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{t('certificate.subtitle')}</p>
        </div>

        <section className="mt-6 rounded-xl border border-slate-800 bg-cq-panel p-5">
          <p className="text-sm text-slate-300">
            {t('certificate.progress', { done: labsDone })}
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-700 to-emerald-400 transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {unlocked
              ? t('certificate.unlocked')
              : t('certificate.unlockHint', { min: UNLOCK_MIN })}
          </p>

          {unlocked && (
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={handlePrint}
                className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-500"
              >
                {t('certificate.download')}
              </button>
              <span className="text-xs text-slate-500">{t('certificate.printHint')}</span>
            </div>
          )}
        </section>

        <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-slate-500">
          {t('certificate.specimen')}
        </p>
      </div>

      <div
        id="cq-certificate"
        className={`relative overflow-hidden rounded-xl border bg-white px-8 py-10 text-slate-900 shadow-xl print:rounded-none print:border-0 print:shadow-none ${
          unlocked ? 'border-emerald-500/40' : 'border-slate-300 opacity-90'
        }`}
      >
        {!unlocked && (
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center print:hidden"
            aria-hidden
          >
            <span className="rotate-[-18deg] select-none text-5xl font-bold tracking-widest text-slate-200/90">
              SPECIMEN
            </span>
          </div>
        )}

        <div className="relative text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-700">
            CyberQuest 365 · {year}
          </p>
          <h2 className="mt-4 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {t('certificate.title')}
          </h2>
          <p className="mt-6 text-xs uppercase tracking-wide text-slate-500">
            {t('certificate.awardedTo')}
          </p>
          <p className="mt-1 font-display text-xl font-semibold text-emerald-800">
            {user.pseudo}
          </p>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-slate-600">
            {t('certificate.forSolving')}
          </p>

          <div className="mx-auto mt-8 grid max-w-lg grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <p className="font-mono text-lg font-bold text-slate-900">
                {labsDone}/{TOTAL_LABS}
              </p>
              <p className="text-[10px] uppercase text-slate-500">
                {t('certificate.labsSolved')}
              </p>
            </div>
            <div>
              <p className="font-mono text-lg font-bold text-slate-900">
                {totalXp.toLocaleString()}
              </p>
              <p className="text-[10px] uppercase text-slate-500">{t('certificate.xp')}</p>
            </div>
            <div>
              <p className="font-mono text-lg font-bold text-slate-900">
                {avgScore != null ? avgScore : '—'}
              </p>
              <p className="text-[10px] uppercase text-slate-500">{t('profile.avgScore')}</p>
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">{gradeLabel}</p>
              <p className="text-[10px] uppercase text-slate-500">{t('certificate.grade')}</p>
            </div>
          </div>

          <p className="mt-10 text-[10px] text-slate-400 print:text-slate-500">
            {t('certificate.verify')} · {user.pseudo} · {year}
          </p>
        </div>
      </div>
    </div>
  );
}
