import { useCallback, useEffect, useMemo, useState } from 'react';
import { useI18n } from '../context/I18nContext';
import * as api from '../api/client';
import type { Lab } from '../types';
import { LabCard } from '../components/LabCard';
import { LabModal } from '../components/LabModal';
import { GradeFooter } from '../components/GradeFooter';

const CURRENT_MONTH = new Date().getUTCMonth() + 1;

const MONTHS: Record<string, string[]> = {
  fr: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  de: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
};

export function CalendarPage() {
  const { t, locale } = useI18n();
  const [month, setMonth] = useState(CURRENT_MONTH);
  const [labs, setLabs] = useState<Lab[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Lab | null>(null);

  const monthsShort = MONTHS[locale] ?? MONTHS.en;

  const load = useCallback(
    async (m: number) => {
      setLoading(true);
      setError(null);
      try {
        const data = await api.fetchLabs(m);
        setLabs(data.labs);
      } catch (err) {
        const key = (err as Error & { apiError?: { messageKey: string } })?.apiError?.messageKey;
        setError(key ? t(key) : t('error.internal'));
        setLabs([]);
      } finally {
        setLoading(false);
      }
    },
    [t]
  );

  useEffect(() => {
    load(month);
  }, [month, load]);

  const completedCount = useMemo(
    () => labs.filter((l) => l.state === 'completed').length,
    [labs]
  );
  const totalInMonth = labs.length;

  function handleSubmitted(labId: string, score: number, xpEarned: number) {
    setLabs((prev) =>
      prev.map((l) =>
        l.id === labId
          ? {
              ...l,
              state: 'completed' as const,
              score,
              xpEarned,
              submittedAt: new Date().toISOString(),
            }
          : l
      )
    );
  }

  return (
    <div className="pb-24">
      <div
        className="mb-6 flex gap-1 overflow-x-auto pb-1"
        role="tablist"
        aria-label={t('nav.calendar')}
      >
        {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
          const active = m === month;
          return (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMonth(m)}
              className={`shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition ${
                active
                  ? 'bg-emerald-600/25 text-emerald-300 ring-1 ring-emerald-500/40'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              {monthsShort[m - 1] ?? m}
              {active && totalInMonth > 0 && (
                <span className="ml-1.5 text-[10px] text-slate-500">
                  {completedCount}/{totalInMonth}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-300"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => load(month)}
            className="rounded px-2 py-1 text-red-200 hover:bg-red-500/20"
          >
            {t('common.retry')}
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
          {Array.from({ length: 14 }).map((_, i) => (
            <div key={i} className="skeleton h-36" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
          {labs.map((lab) => (
            <LabCard key={lab.id} lab={lab} onSelect={setSelected} />
          ))}
          {labs.length === 0 && !error && (
            <p className="col-span-full text-center text-slate-500">—</p>
          )}
        </div>
      )}

      {selected && (
        <LabModal
          lab={selected}
          onClose={() => setSelected(null)}
          onSubmitted={handleSubmitted}
        />
      )}

      <GradeFooter />
    </div>
  );
}
