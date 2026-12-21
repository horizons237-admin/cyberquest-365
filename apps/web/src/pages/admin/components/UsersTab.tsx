import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Search, Shield, ShieldOff, UserX } from 'lucide-react';
import {
  deleteAdminUser,
  fetchAdminUser,
  fetchAdminUsers,
  resetAdminUserProgress,
  setAdminUserDisabled,
  setAdminUserRole,
} from '../../../api/client';
import { useI18n } from '../../../context/I18nContext';
import type { AdminUser, AdminUserDetail } from '../../../types/admin';
import {
  Card,
  Dialog,
  ErrorBanner,
  Pagination,
  TypedConfirm,
  apiErrorKey,
  btnCls,
  inputCls,
  selectCls,
  smallBtnCls,
  smallDangerBtnCls,
} from './shared';

const PAGE_SIZE = 20;

function formatDate(iso: string, locale: string) {
  return new Date(iso).toLocaleString(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  });
}

function RoleBadge({ role }: { role: AdminUser['role'] }) {
  const { t } = useI18n();
  return role === 'ADMIN' ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-300">
      <Shield className="h-3 w-3" />
      {t('admin.users.roleAdmin')}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-700/40 px-2 py-0.5 text-xs font-medium text-slate-400">
      {t('admin.users.roleUser')}
    </span>
  );
}

function UserDetailDialog({
  user,
  onClose,
  onChanged,
}: {
  user: AdminUser;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { t, locale } = useI18n();
  const [detail, setDetail] = useState<AdminUserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setDetail(await fetchAdminUser(user.id));
    } catch (err) {
      const key = apiErrorKey(err);
      setError(key ? t(key) : t('error.internal'));
    } finally {
      setLoading(false);
    }
  }, [user.id, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (fn: () => Promise<unknown>, okMsg: string) => {
    setBusy(true);
    setFeedback(null);
    try {
      await fn();
      setFeedback({ kind: 'ok', text: okMsg });
      await load();
      onChanged();
    } catch (err) {
      const key = apiErrorKey(err);
      setFeedback({ kind: 'err', text: key ? t(key) : t('error.internal') });
    } finally {
      setBusy(false);
    }
  };

  const disabled = user.disabledAt !== null;

  return (
    <Dialog title={user.pseudo} onClose={onClose} wide>
      {loading ? (
        <div className="space-y-3">
          <div className="skeleton h-10" />
          <div className="skeleton h-10" />
          <div className="skeleton h-24" />
        </div>
      ) : error || !detail ? (
        <ErrorBanner message={error ?? t('error.internal')} onRetry={() => void load()} />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt="" className="h-12 w-12 rounded-full object-cover" />
            ) : (
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-800 text-lg font-bold text-slate-300">
                {user.pseudo.charAt(0).toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-slate-100">{user.email}</p>
              <p className="text-xs text-slate-500">
                {t('admin.users.memberSince')} {formatDate(user.createdAt, locale)}
              </p>
            </div>
            <RoleBadge role={user.role} />
            {disabled && (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-xs font-medium text-red-300">
                <UserX className="h-3 w-3" />
                {t('admin.users.disabled')}
              </span>
            )}
          </div>

          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
              <dt className="text-xs text-slate-500">{t('admin.users.totalXp')}</dt>
              <dd className="font-mono text-lg font-bold text-amber-300">
                {detail.stats.totalXp.toLocaleString()}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
              <dt className="text-xs text-slate-500">{t('admin.users.labsCompleted')}</dt>
              <dd className="font-mono text-lg font-bold text-emerald-300">
                {detail.stats.labsCompleted.toLocaleString()}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
              <dt className="text-xs text-slate-500">{t('admin.users.avgScore')}</dt>
              <dd className="font-mono text-lg font-bold text-cyan-300">
                {detail.stats.avgScore === null ? '—' : detail.stats.avgScore.toFixed(1)}
              </dd>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
              <dt className="text-xs text-slate-500">{t('admin.users.friends')}</dt>
              <dd className="font-mono text-lg font-bold text-violet-300">
                {detail.stats.friendsCount.toLocaleString()}
              </dd>
            </div>
          </dl>

          <div>
            <h3 className="mb-2 text-sm font-medium text-slate-300">{t('admin.users.loginType')}</h3>
            <p className="text-sm text-slate-400">
              {user.loginType === 'google' ? t('admin.users.loginGoogle') : t('admin.users.loginPassword')}
            </p>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-medium text-slate-300">
              {t('admin.users.recentSubmissions')}
            </h3>
            {detail.recentSubmissions.length === 0 ? (
              <p className="text-sm text-slate-500">{t('admin.users.noSubmissions')}</p>
            ) : (
              <ul className="divide-y divide-slate-800/80 rounded-xl border border-slate-800">
                {detail.recentSubmissions.map((s, i) => (
                  <li key={`${s.labId}-${i}`} className="flex items-center gap-3 px-3 py-2 text-sm">
                    <span className="font-mono text-xs text-slate-400">{s.labId}</span>
                    <span className="flex-1 text-right font-mono text-xs text-slate-500">
                      {formatDate(s.submittedAt, locale)}
                    </span>
                    <span className="font-mono text-xs text-cyan-300">{s.score}/100</span>
                    <span className="font-mono text-xs text-amber-300">+{s.xpEarned} XP</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-4 border-t border-slate-800 pt-4">
            <div className="flex flex-wrap gap-2">
              {user.role === 'ADMIN' ? (
                <button
                  type="button"
                  className={smallBtnCls}
                  disabled={busy}
                  onClick={() =>
                    void run(
                      () => setAdminUserRole(user.id, 'USER'),
                      t('admin.users.roleUpdated')
                    )
                  }
                >
                  <ShieldOff className="h-3.5 w-3.5" />
                  {t('admin.users.revokeAdmin')}
                </button>
              ) : (
                <button
                  type="button"
                  className={smallBtnCls}
                  disabled={busy}
                  onClick={() =>
                    void run(
                      () => setAdminUserRole(user.id, 'ADMIN'),
                      t('admin.users.roleUpdated')
                    )
                  }
                >
                  <Shield className="h-3.5 w-3.5" />
                  {t('admin.users.makeAdmin')}
                </button>
              )}
              {disabled ? (
                <button
                  type="button"
                  className={smallBtnCls}
                  disabled={busy}
                  onClick={() =>
                    void run(
                      () => setAdminUserDisabled(user.id, false),
                      t('admin.users.enabled')
                    )
                  }
                >
                  {t('admin.users.enable')}
                </button>
              ) : (
                <button
                  type="button"
                  className={smallDangerBtnCls}
                  disabled={busy}
                  onClick={() =>
                    void run(
                      () => setAdminUserDisabled(user.id, true),
                      t('admin.users.disabledDone')
                    )
                  }
                >
                  <UserX className="h-3.5 w-3.5" />
                  {t('admin.users.disable')}
                </button>
              )}
            </div>

            <TypedConfirm
              label={t('admin.users.resetProgressLabel', { pseudo: user.pseudo })}
              confirmWord={user.pseudo}
              buttonLabel={t('admin.users.resetProgress')}
              busy={busy}
              feedback={feedback}
              onConfirm={(word) =>
                void run(
                  () => resetAdminUserProgress(user.id, word),
                  t('admin.users.progressReset')
                )
              }
            />
            <TypedConfirm
              label={t('admin.users.deleteLabel', { pseudo: user.pseudo })}
              confirmWord={user.pseudo}
              buttonLabel={t('admin.users.delete')}
              busy={busy}
              feedback={feedback}
              onConfirm={(word) =>
                void run(
                  async () => {
                    await deleteAdminUser(user.id, word);
                    onClose();
                  },
                  t('admin.users.deleted')
                )
              }
            />
          </div>
        </div>
      )}
    </Dialog>
  );
}

export function UsersTab() {
  const { t } = useI18n();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [role, setRole] = useState<'' | 'USER' | 'ADMIN'>('');
  const [sort, setSort] = useState<'createdAt' | 'pseudo' | 'email'>('createdAt');
  const [dir, setDir] = useState<'asc' | 'desc'>('desc');
  const [data, setData] = useState<{ users: AdminUser[]; total: number; pages: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AdminUser | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminUsers({
        page,
        pageSize: PAGE_SIZE,
        q: search || undefined,
        role: role || undefined,
        sort,
        dir,
      });
      setData({ users: res.users, total: res.total, pages: res.pages });
    } catch (err) {
      const key = apiErrorKey(err);
      setError(key ? t(key) : t('error.internal'));
    } finally {
      setLoading(false);
    }
  }, [page, search, role, sort, dir, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleSort = (field: 'createdAt' | 'pseudo' | 'email') => {
    if (sort === field) {
      setDir(dir === 'asc' ? 'desc' : 'asc');
    } else {
      setSort(field);
      setDir('asc');
    }
    setPage(1);
  };

  const SortHeader = ({ field, label }: { field: 'createdAt' | 'pseudo' | 'email'; label: string }) => (
    <button
      type="button"
      onClick={() => toggleSort(field)}
      className="inline-flex items-center gap-1 hover:text-slate-300"
    >
      {label}
      {sort === field &&
        (dir === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}
    </button>
  );

  return (
    <div className="space-y-4">
      <Card>
        <form
          className="mb-4 flex flex-wrap items-center gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(q);
          }}
        >
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('admin.users.searchPlaceholder')}
              className={`${inputCls} pl-9`}
            />
          </div>
          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value as '' | 'USER' | 'ADMIN');
              setPage(1);
            }}
            className={selectCls}
            aria-label={t('admin.users.filterRole')}
          >
            <option value="">{t('admin.users.allRoles')}</option>
            <option value="USER">{t('admin.users.roleUser')}</option>
            <option value="ADMIN">{t('admin.users.roleAdmin')}</option>
          </select>
          <button type="submit" className={btnCls}>
            {t('admin.users.search')}
          </button>
        </form>

        {loading ? (
          <div className="space-y-2">
            <div className="skeleton h-10" />
            <div className="skeleton h-10" />
            <div className="skeleton h-10" />
            <div className="skeleton h-10" />
          </div>
        ) : error ? (
          <ErrorBanner message={error} onRetry={() => void load()} />
        ) : data && data.users.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">{t('admin.users.empty')}</p>
        ) : data ? (
          <>
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-slate-800 bg-slate-900/80 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">
                      <SortHeader field="pseudo" label={t('admin.users.colPseudo')} />
                    </th>
                    <th className="px-3 py-2.5">
                      <SortHeader field="email" label={t('admin.users.colEmail')} />
                    </th>
                    <th className="px-3 py-2.5">{t('admin.users.colRole')}</th>
                    <th className="px-3 py-2.5">{t('admin.users.colLogin')}</th>
                    <th className="px-3 py-2.5">
                      <SortHeader field="createdAt" label={t('admin.users.colCreated')} />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.users.map((u) => (
                    <tr
                      key={u.id}
                      onClick={() => setSelected(u)}
                      className="cursor-pointer border-b border-slate-800/80 transition last:border-0 hover:bg-slate-800/40"
                    >
                      <td className="px-3 py-2.5">
                        <span className="flex items-center gap-2">
                          {u.avatarUrl ? (
                            <img src={u.avatarUrl} alt="" className="h-7 w-7 rounded-full object-cover" />
                          ) : (
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-slate-400">
                              {u.pseudo.charAt(0).toUpperCase()}
                            </span>
                          )}
                          <span className="font-medium text-slate-200">{u.pseudo}</span>
                          {u.disabledAt && <UserX className="h-3.5 w-3.5 text-red-400" />}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-slate-400">{u.email}</td>
                      <td className="px-3 py-2.5">
                        <RoleBadge role={u.role} />
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-500">
                        {u.loginType === 'google' ? t('admin.users.loginGoogle') : t('admin.users.loginPassword')}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-slate-500">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="pt-3 text-xs text-slate-500">{t('admin.users.total', { count: data.total })}</p>
            <Pagination page={page} pages={data.pages} onPage={setPage} />
          </>
        ) : null}
      </Card>

      {selected && (
        <UserDetailDialog
          user={selected}
          onClose={() => setSelected(null)}
          onChanged={() => void load()}
        />
      )}
    </div>
  );
}
