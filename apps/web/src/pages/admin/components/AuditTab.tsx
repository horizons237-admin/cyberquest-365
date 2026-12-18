import { useCallback, useEffect, useState } from 'react';
import { fetchAdminAudit } from '../../../api/client';
import { useI18n } from '../../../context/I18nContext';
import type { AdminAuditEntry } from '../../../types/admin';
import { Card, ErrorBanner, Pagination, apiErrorKey, selectCls } from './shared';

const PAGE_SIZE = 25;

const KNOWN_ACTIONS = [
  'user.role_change',
  'user.disable',
  'user.enable',
  'user.reset_progress',
  'user.delete',
  'lab.create',
  'lab.update',
  'lab.unlock',
  'lab.flag_rotate',
  'lab.flag_view',
  'rankings.recompute',
  'flags.rotate_all',
  'year.reseed',
];

function prettyDetails(details: unknown): string {
  if (details === null || details === undefined) return '—';
  try {
    return JSON.stringify(details, null, 2);
  } catch {
    return String(details);
  }
}

export function AuditTab() {
  const { t, locale } = useI18n();
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const [data, setData] = useState<{ entries: AdminAuditEntry[]; total: number; pages: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminAudit({
        page,
        pageSize: PAGE_SIZE,
        action: action || undefined,
      });
      setData({ entries: res.entries, total: res.total, pages: res.pages });
    } catch (err) {
      const key = apiErrorKey(err);
      setError(key ? t(key) : t('error.internal'));
    } finally {
      setLoading(false);
    }
  }, [page, action, t]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
          className={selectCls}
          aria-label={t('admin.audit.filterAction')}
        >
          <option value="">{t('admin.audit.allActions')}</option>
          {KNOWN_ACTIONS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="space-y-2">
          <div className="skeleton h-10" />
          <div className="skeleton h-10" />
          <div className="skeleton h-10" />
          <div className="skeleton h-10" />
        </div>
      ) : error ? (
        <ErrorBanner message={error} onRetry={() => void load()} />
      ) : data && data.entries.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">{t('admin.audit.empty')}</p>
      ) : data ? (
        <>
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-slate-800 bg-slate-900/80 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">{t('admin.audit.colDate')}</th>
                  <th className="px-3 py-2.5">{t('admin.audit.colAdmin')}</th>
                  <th className="px-3 py-2.5">{t('admin.audit.colAction')}</th>
                  <th className="px-3 py-2.5">{t('admin.audit.colTarget')}</th>
                  <th className="px-3 py-2.5">{t('admin.audit.colDetails')}</th>
                </tr>
              </thead>
              <tbody>
                {data.entries.map((e) => (
                  <tr key={e.id} className="border-b border-slate-800/80 align-top transition last:border-0 hover:bg-slate-800/40">
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-slate-500">
                      {new Date(e.createdAt).toLocaleString(locale, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                        timeZone: 'UTC',
                      })}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-slate-300">
                      {e.adminPseudo ?? <span className="text-slate-600">—</span>}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span className="rounded-full bg-cyan-500/15 px-2 py-0.5 font-mono text-xs text-cyan-300">
                        {e.action}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-slate-400">
                      {e.targetType}
                      {e.targetId ? `:${e.targetId}` : ''}
                    </td>
                    <td className="px-3 py-2.5">
                      <pre className="max-w-[320px] overflow-x-auto whitespace-pre-wrap break-all rounded-lg bg-slate-900/70 px-2.5 py-1.5 font-mono text-[11px] leading-relaxed text-slate-400">
                        {prettyDetails(e.details)}
                      </pre>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="pt-3 text-xs text-slate-500">{t('admin.audit.total', { count: data.total })}</p>
          <Pagination page={page} pages={data.pages} onPage={setPage} />
        </>
      ) : null}
    </Card>
  );
}
