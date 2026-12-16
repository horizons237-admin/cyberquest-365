import { useI18n } from '../context/I18nContext';
import type { GradeId } from '../types';

const LADDER: { id: GradeId; minXp: number; labelKey: string }[] = [
  { id: 'novice', minXp: 0, labelKey: 'grade.novice' },
  { id: 'apprenti', minXp: 2000, labelKey: 'grade.apprenti' },
  { id: 'hacker', minXp: 8000, labelKey: 'grade.hacker' },
  { id: 'maitre', minXp: 20000, labelKey: 'grade.maitre' },
  { id: 'legende', minXp: 40000, labelKey: 'grade.legende' },
];

interface GradesLadderProps {
  currentId: GradeId;
  totalXp: number;
}

export function GradesLadder({ currentId, totalXp }: GradesLadderProps) {
  const { t } = useI18n();
  const currentIdx = LADDER.findIndex((g) => g.id === currentId);

  return (
    <section className="rounded-2xl border border-slate-800 bg-cq-panel p-4 sm:p-5">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
        {t('profile.grades')}
      </h2>

      <ul className="space-y-1">
        {LADDER.map((g) => {
          const reached = totalXp >= g.minXp;
          const isCurrent = g.id === currentId;

          return (
            <li
              key={g.id}
              className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm transition ${
                isCurrent
                  ? 'bg-amber-500/10 ring-1 ring-amber-500/40'
                  : reached
                    ? 'text-slate-200'
                    : 'text-slate-500'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                    isCurrent
                      ? 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.6)]'
                      : reached
                        ? 'bg-emerald-500'
                        : 'bg-slate-600'
                  }`}
                  aria-hidden
                />
                <span
                  className={`truncate ${
                    isCurrent ? 'font-semibold text-amber-100' : ''
                  }`}
                >
                  {t(g.labelKey)}
                  {isCurrent && (
                    <span className="ml-2 text-[10px] font-normal uppercase tracking-wide text-amber-400/90">
                      · {t('profile.current')}
                    </span>
                  )}
                </span>
              </span>

              <span className="ml-3 shrink-0 font-mono text-xs text-slate-500">
                {g.minXp.toLocaleString()} {t('profile.xp')}
              </span>
            </li>
          );
        })}
      </ul>

      {currentIdx < LADDER.length - 1 && (
        <p className="mt-3 text-xs text-slate-500">
          {t('profile.xpToNext', {
            xp: (LADDER[currentIdx + 1].minXp - totalXp).toLocaleString(),
            grade: t(LADDER[currentIdx + 1].labelKey),
          })}
        </p>
      )}
      {currentIdx === LADDER.length - 1 && (
        <p className="mt-3 text-xs text-amber-400/90">{t('profile.maxGrade')}</p>
      )}
    </section>
  );
}
