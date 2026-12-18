import { useCallback, useEffect, useState } from 'react';
import { Trophy, Users, UserPlus, Zap } from 'lucide-react';
import { fetchAdminDashboard } from '../../../api/client';
import { useI18n } from '../../../context/I18nContext';
import type { AdminDashboard } from '../../../types/admin';
import { Card, ErrorBanner, apiErrorKey } from './shared';

const MONTHS: Record<string, string[]> = {
  fr: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  de: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
};

function StatCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  accent: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-800 bg-cq-panel p-5">
      <div className={`rounded-xl p-3 ${accent}`}>{icon}</div>
      <div className="min-w-0">
        <p className="truncate text-sm text-slate-400">{label}</p>
        <p className="font-display text-2xl font-bold text-slate-100">{value.toLocaleString()}</p>
      </div>
    </div>
  );
}

export function DashboardTab() {
  const { t, locale } = useI18n();
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchAdminDashboard());
    } catch (err) {
      const key = apiErrorKey(err);
      setError(key ? t(key) : t('error.internal'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="skeleton h-24" />
          <div className="skeleton h-24" />
          <div className="skeleton h-24" />
        </div>
        <div className="skeleton h-48" />
      </div>
    );
  }

  if (error || !data) {
    return <ErrorBanner message={error ?? t('error.internal')} onRetry={() => void load()} />;
  }

  const months = MONTHS[locale] ?? MONTHS.fr;
  const maxLabs = Math.max(1, ...data.labsPerMonth.map((m) => m.labsDone));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          icon={<Users className="h-6 w-6 text-emerald-300" />}
          label={t('admin.dash.totalUsers')}
          value={data.totalUsers}
          accent="bg-emerald-600/15"
        />
        <StatCard
          icon={<UserPlus className="h-6 w-6 text-cyan-300" />}
          label={t('admin.dash.newUsers7d')}
          value={data.newUsers7d}
          accent="bg-cyan-600/15"
        />
        <StatCard
          icon={<Zap className="h-6 w-6 text-amber-300" />}
          label={t('admin.dash.submissionsToday')}
          value={data.submissionsToday}
          accent="bg-amber-600/15"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title={t('admin.dash.labsPerMonth')}>
          <div className="flex h-40 items-end gap-1.5" role="img" aria-label={t('admin.dash.labsPerMonth')}>
            {data.labsPerMonth.map((m) => (
              <div key={m.month} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                <span className="font-mono text-[10px] text-slate-400">{m.labsDone}</span>
                <div
                  className="w-full rounded-t bg-emerald-600/60 transition hover:bg-emerald-500/80"
                  style={{ height: `${Math.max(4, (m.labsDone / maxLabs) * 100)}%` }}
                  title={`${months[m.month - 1]}: ${m.labsDone}`}
                />
                <span className="truncate text-[10px] uppercase text-slate-500">{months[m.month - 1]}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title={t('admin.dash.topPlayers')}>
          {data.topPlayers.length === 0 ? (
            <p className="text-sm text-slate-500">{t('admin.dash.noTopPlayers')}</p>
          ) : (
            <ol className="space-y-2">
              {data.topPlayers.map((p) => (
                <li
                  key={p.userId}
                  className="flex items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-900/40 px-3 py-2"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500/15 font-mono text-xs font-bold text-amber-300">
                    {p.rank}
                  </span>
                  {p.avatarUrl ? (
                    <img src={p.avatarUrl} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
                  ) : (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-slate-400">
                      {p.pseudo.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="min-w-0 flex-1 truncate text-sm text-slate-200">{p.pseudo}</span>
                  <span className="flex items-center gap-1 font-mono text-xs text-amber-300">
                    <Trophy className="h-3.5 w-3.5" />
                    {p.xp.toLocaleString()}
                  </span>
                  <span className="hidden font-mono text-xs text-slate-500 sm:inline">
                    {t('admin.dash.labsDone', { count: p.labsDone })}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  );
}
