import { useI18n } from '../context/I18nContext';
import type { LeaderboardEntry } from '../types';

const TOTAL_LABS = 365;

interface PodiumProps {
  entries: LeaderboardEntry[];
  totalLabs?: number;
}

/** Visual order: 2nd · 1st · 3rd */
const VISUAL = [
  { rankIdx: 1, height: 'h-32', medal: '🥈' },
  { rankIdx: 0, height: 'h-40', medal: '🥇' },
  { rankIdx: 2, height: 'h-28', medal: '🥉' },
] as const;

export function Podium({ entries, totalLabs = TOTAL_LABS }: PodiumProps) {
  const { t } = useI18n();
  const top3 = [entries[0], entries[1], entries[2]].filter(Boolean);
  if (top3.length === 0) return null;

  return (
    <div className="mb-8 flex items-end justify-center gap-3 sm:gap-6">
      {VISUAL.map(({ rankIdx, height, medal }) => {
        const entry = top3[rankIdx];
        if (!entry) {
          return <div key={rankIdx} className="w-24 sm:w-32" />;
        }
        const isFirst = entry.rank === 1;
        const ring =
          entry.rank === 1
            ? 'ring-amber-400/50'
            : entry.rank === 2
              ? 'ring-slate-300/30'
              : 'ring-amber-700/40';

        return (
          <div key={entry.userId} className={`flex w-24 flex-col items-center sm:w-32 ${height}`}>
            <div
              className={`flex w-full flex-1 flex-col items-center justify-end rounded-t-xl border border-slate-700 bg-gradient-to-b from-slate-800/90 to-slate-900 px-2 pb-3 pt-4 ring-2 ${ring} ${
                entry.isCurrentUser ? 'ring-emerald-400/50' : ''
              }`}
            >
              <span className="mb-1 text-2xl" aria-hidden>
                {medal}
              </span>
              {entry.avatarUrl ? (
                <img
                  src={entry.avatarUrl}
                  alt=""
                  className={`mb-2 rounded-full bg-slate-700 ${isFirst ? 'h-14 w-14' : 'h-10 w-10'}`}
                  width={isFirst ? 56 : 40}
                  height={isFirst ? 56 : 40}
                />
              ) : (
                <div
                  className={`mb-2 flex items-center justify-center rounded-full bg-slate-700 font-display font-bold text-slate-300 ${
                    isFirst ? 'h-14 w-14 text-lg' : 'h-10 w-10 text-sm'
                  }`}
                >
                  {entry.pseudo.slice(0, 1).toUpperCase()}
                </div>
              )}
              <p
                className={`max-w-full truncate text-center font-medium ${
                  entry.isCurrentUser ? 'text-emerald-300' : 'text-slate-100'
                } ${isFirst ? 'text-sm' : 'text-xs'}`}
              >
                {entry.pseudo}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                {entry.labsDone}/{totalLabs}
              </p>
              <p className="font-mono text-xs font-semibold text-amber-400/90">
                {entry.xp.toLocaleString()} {t('leaderboard.xp')}
              </p>
              <p className="text-[10px] text-slate-500">{t(entry.grade.labelKey)}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
