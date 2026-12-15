import { useCallback, useEffect, useState } from 'react';
import { useI18n } from '../context/I18nContext';
import * as api from '../api/client';
import type { LeaderboardEntry } from '../types';
import { Podium } from '../components/Podium';
import { LeaderboardTable } from '../components/LeaderboardTable';

type Scope = 'month' | 'year' | 'all';

const MONTHS: Record<string, string[]> = {
  fr: [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
  ],
  en: [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ],
  de: [
    'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
    'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember',
  ],
};

export function LeaderboardPage() {
  const { t, locale } = useI18n();
  const now = new Date();
  const [scope, setScope] = useState<Scope>('month');
  const [year, setYear] = useState(now.getUTCFullYear());
  const [month, setMonth] = useState(now.getUTCMonth() + 1);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const monthNames = MONTHS[locale] ?? MONTHS.en;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.fetchLeaderboard({
        scope,
        year: scope !== 'all' ? year : undefined,
        month: scope === 'month' ? month : undefined,
        limit: 50,
      });
      setEntries(data.entries);
    } catch (err) {
      const key = (err as Error & { apiError?: { messageKey: string } })?.apiError?.messageKey;
      setError(key ? t(key) : t('error.internal'));
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, [scope, year, month, t]);

  useEffect(() => {
    load();
  }, [load]);

  const scopes: { id: Scope; label: string }[] = [
    { id: 'month', label: t('leaderboard.monthly') },
    { id: 'year', label: t('leaderboard.yearly') },
    { id: 'all', label: t('leaderboard.allTime') },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold text-slate-100">
          {t('leaderboard.title')}
        </h1>

        <div
          className="flex gap-1 rounded-lg border border-slate-700 bg-slate-900/50 p-1"
          role="tablist"
        >
          {scopes.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={scope === s.id}
              onClick={() => setScope(s.id)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                scope === s.id
                  ? 'bg-emerald-600/25 text-emerald-300'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        {scope !== 'all' && (
          <div>
            <label htmlFor="lb-year" className="sr-only">
              {t('leaderboard.year')}
            </label>
            <select
              id="lb-year"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-200"
            >
              {[year, year - 1, year - 2]
                .filter((y, i, a) => a.indexOf(y) === i)
                .map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
            </select>
          </div>
        )}
        {scope === 'month' && (
          <div>
            <label htmlFor="lb-month" className="sr-only">
              {t('leaderboard.selectMonth')}
            </label>
            <select
              id="lb-month"
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-200"
            >
              {monthNames.map((name, i) => (
                <option key={i} value={i + 1}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={load}
            className="rounded px-2 py-1 text-red-200 hover:bg-red-500/20"
          >
            {t('common.retry')}
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          <div className="flex justify-center gap-4">
            <div className="skeleton h-36 w-24 sm:w-32" />
            <div className="skeleton h-44 w-24 sm:w-32" />
            <div className="skeleton h-32 w-24 sm:w-32" />
          </div>
          <div className="space-y-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton h-12" />
            ))}
          </div>
        </div>
      ) : (
        <>
          <Podium
            entries={entries}
            totalLabs={scope === 'month' ? new Date(year, month, 0).getDate() : 365}
          />
          <LeaderboardTable
            entries={entries}
            showVariation={scope === 'month'}
            totalLabs={scope === 'month' ? new Date(year, month, 0).getDate() : 365}
          />
        </>
      )}
    </div>
  );
}
