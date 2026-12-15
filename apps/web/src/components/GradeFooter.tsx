import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';

export function GradeFooter() {
  const { stats, user } = useAuth();
  const { t } = useI18n();

  if (!user || !stats) return null;

  const gradeLabel = t(stats.grade.labelKey);
  const missing = stats.xpToNextGrade;

  return (
    <footer className="sticky bottom-0 z-40 border-t border-slate-800 bg-cq-dark/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            {t('calendar.yourGrade')}
          </p>
          <p className="font-display text-lg font-semibold text-emerald-400">{gradeLabel}</p>
        </div>
        <div className="text-right text-sm text-slate-300">
          <span className="font-mono font-medium text-slate-100">{stats.totalXp}</span>{' '}
          {t('calendar.xp')}
          {missing != null && (
            <p className="text-xs text-slate-500">
              {t('calendar.xpMissing', { xp: missing })}
            </p>
          )}
          {missing == null && (
            <p className="text-xs text-amber-400/90">★ {t('grade.legende')}</p>
          )}
        </div>
      </div>
    </footer>
  );
}
