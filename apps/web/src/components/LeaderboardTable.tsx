import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import type { LeaderboardEntry } from '../types';

const TOTAL_LABS = 365;

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  showVariation: boolean;
  totalLabs?: number;
}

function VariationCell({ value }: { value: number | null }) {
  if (value == null || value === 0) {
    return (
      <span className="inline-flex items-center gap-0.5 text-slate-500" aria-label="=">
        <Minus className="h-3 w-3" aria-hidden />
      </span>
    );
  }
  if (value > 0) {
    return (
      <span className="inline-flex items-center gap-0.5 font-medium text-emerald-400" aria-label={`+${value}`}>
        <ArrowUp className="h-3 w-3" aria-hidden />
        {value}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5 font-medium text-red-400" aria-label={`${value}`}>
      <ArrowDown className="h-3 w-3" aria-hidden />
      {Math.abs(value)}
    </span>
  );
}

export function LeaderboardTable({
  entries,
  showVariation,
  totalLabs = TOTAL_LABS,
}: LeaderboardTableProps) {
  const { t } = useI18n();

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800">
      <table className="w-full min-w-[600px] text-left text-sm">
        <thead className="border-b border-slate-800 bg-slate-900/80 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th scope="col" className="px-3 py-3 font-medium">
              {t('leaderboard.rank')}
            </th>
            <th scope="col" className="px-3 py-3 font-medium">
              {t('leaderboard.pseudo')}
            </th>
            <th scope="col" className="px-3 py-3 font-medium text-right">
              {t('leaderboard.labs')}
            </th>
            <th scope="col" className="px-3 py-3 font-medium text-right">
              {t('leaderboard.xp')}
            </th>
            <th scope="col" className="px-3 py-3 font-medium">
              {t('leaderboard.grade')}
            </th>
            {showVariation && (
              <th scope="col" className="px-3 py-3 font-medium text-right">
                {t('leaderboard.variation')}
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr
              key={entry.userId}
              className={`border-b border-slate-800/80 transition ${
                entry.isCurrentUser
                  ? 'bg-emerald-950/50 ring-1 ring-inset ring-emerald-500/40'
                  : 'hover:bg-slate-800/40'
              }`}
            >
              <td className="px-3 py-2.5 font-mono text-slate-300">
                {entry.rank <= 3 ? (
                  <span aria-label={`#${entry.rank}`}>
                    {entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : '🥉'}
                  </span>
                ) : (
                  <span>#{entry.rank}</span>
                )}
              </td>
              <td className="px-3 py-2.5">
                <div className="flex items-center gap-2">
                  {entry.avatarUrl ? (
                    <img
                      src={entry.avatarUrl}
                      alt=""
                      className="h-7 w-7 rounded-full bg-slate-700"
                      width={28}
                      height={28}
                    />
                  ) : (
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-700 text-xs font-medium text-slate-300">
                      {entry.pseudo.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <span
                    className={`font-medium ${
                      entry.isCurrentUser ? 'text-emerald-300' : 'text-slate-100'
                    }`}
                  >
                    {entry.pseudo}
                    {entry.isCurrentUser && (
                      <span className="ml-1.5 rounded bg-emerald-600/30 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
                        {t('leaderboard.you')}
                      </span>
                    )}
                  </span>
                </div>
              </td>
              <td className="px-3 py-2.5 text-right font-mono text-slate-400">
                <span className="text-slate-200">{entry.labsDone}</span>
                <span className="text-slate-600">/{totalLabs}</span>
              </td>
              <td className="px-3 py-2.5 text-right font-mono font-medium text-amber-400/90">
                {entry.xp.toLocaleString()}
              </td>
              <td className="px-3 py-2.5 text-xs text-slate-400">{t(entry.grade.labelKey)}</td>
              {showVariation && (
                <td className="px-3 py-2.5 text-right">
                  <VariationCell value={entry.variation} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {entries.length === 0 && (
        <p className="px-4 py-8 text-center text-sm text-slate-500">—</p>
      )}
    </div>
  );
}
