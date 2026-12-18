import { useCallback, useEffect, useState } from 'react';
import { Eye, KeyRound, Pencil, Plus, RefreshCw, Unlock } from 'lucide-react';
import {
  createAdminLab,
  fetchAdminLabs,
  fetchAdminLabFlag,
  rotateAdminLabFlag,
  unlockAdminLab,
  updateAdminLab,
} from '../../../api/client';
import { useI18n } from '../../../context/I18nContext';
import type { Category } from '../../../types';
import type { AdminLab, CreateLabInput, UpdateLabInput } from '../../../types/admin';
import {
  Card,
  Dialog,
  ErrorBanner,
  FeedbackLine,
  Pagination,
  apiErrorKey,
  btnCls,
  inputCls,
  selectCls,
  smallBtnCls,
} from './shared';

const PAGE_SIZE = 20;

const CATEGORIES: Category[] = ['WEB', 'IA_LLM', 'AGENTS', 'CICD', 'CLOUD', 'CRYPTO_RESEAU', 'AUTRES'];

const BADGE: Record<Category, string> = {
  WEB: 'badge-WEB',
  IA_LLM: 'badge-IA_LLM',
  AGENTS: 'badge-AGENTS',
  CICD: 'badge-CICD',
  CLOUD: 'badge-CLOUD',
  CRYPTO_RESEAU: 'badge-CRYPTO_RESEAU',
  AUTRES: 'badge-AUTRES',
};

const MONTHS: Record<string, string[]> = {
  fr: ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
};

function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

function LabFormDialog({
  lab,
  onClose,
  onSaved,
}: {
  lab: AdminLab | null; // null = create
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const [form, setForm] = useState<{
    id: string;
    dayOfYear: string;
    month: string;
    dayOfMonth: string;
    title: string;
    category: Category;
    difficulty: string;
    xp: string;
    unlockAt: string;
    maxScore: string;
  }>(() =>
    lab
      ? {
          id: lab.id,
          dayOfYear: String(lab.dayOfYear),
          month: String(lab.month),
          dayOfMonth: String(lab.dayOfMonth),
          title: lab.title,
          category: lab.category,
          difficulty: String(lab.difficulty),
          xp: String(lab.xp),
          unlockAt: toLocalInput(lab.unlockAt),
          maxScore: String(lab.maxScore),
        }
      : {
          id: '',
          dayOfYear: '',
          month: '',
          dayOfMonth: '',
          title: '',
          category: 'WEB',
          difficulty: '3',
          xp: '200',
          unlockAt: '',
          maxScore: '100',
        }
  );
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const set = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      if (lab) {
        const data: UpdateLabInput = {
          title: form.title,
          category: form.category,
          difficulty: Number(form.difficulty),
          xp: Number(form.xp),
          unlockAt: new Date(form.unlockAt).toISOString(),
          maxScore: Number(form.maxScore),
        };
        await updateAdminLab(lab.id, data);
      } else {
        const data: CreateLabInput = {
          id: form.id.trim(),
          dayOfYear: Number(form.dayOfYear),
          month: Number(form.month),
          dayOfMonth: Number(form.dayOfMonth),
          title: form.title,
          category: form.category,
          difficulty: Number(form.difficulty),
          xp: Number(form.xp),
          unlockAt: new Date(form.unlockAt).toISOString(),
          maxScore: Number(form.maxScore),
        };
        await createAdminLab(data);
      }
      setFeedback({ kind: 'ok', text: t('admin.labs.saved') });
      onSaved();
      onClose();
    } catch (err) {
      const key = apiErrorKey(err);
      setFeedback({ kind: 'err', text: key ? t(key) : t('error.internal') });
    } finally {
      setBusy(false);
    }
  };

  const field = (label: string, node: React.ReactNode) => (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-300">{label}</label>
      {node}
    </div>
  );

  return (
    <Dialog title={lab ? t('admin.labs.editTitle', { id: lab.id }) : t('admin.labs.createTitle')} onClose={onClose} wide>
      <form onSubmit={(e) => void submit(e)} className="space-y-4">
        {!lab && (
          <div className="grid grid-cols-3 gap-3">
            {field(t('admin.labs.fId'), (
              <input
                value={form.id}
                onChange={(e) => set('id', e.target.value)}
                placeholder="Q042"
                pattern="Q[0-9]{3}"
                required
                className={inputCls}
              />
            ))}
            {field(t('admin.labs.fDayOfYear'), (
              <input
                type="number"
                min={1}
                max={365}
                value={form.dayOfYear}
                onChange={(e) => set('dayOfYear', e.target.value)}
                required
                className={inputCls}
              />
            ))}
            {field(t('admin.labs.fMonth'), (
              <input
                type="number"
                min={1}
                max={12}
                value={form.month}
                onChange={(e) => set('month', e.target.value)}
                required
                className={inputCls}
              />
            ))}
            {field(t('admin.labs.fDayOfMonth'), (
              <input
                type="number"
                min={1}
                max={31}
                value={form.dayOfMonth}
                onChange={(e) => set('dayOfMonth', e.target.value)}
                required
                className={inputCls}
              />
            ))}
          </div>
        )}
        {field(t('admin.labs.fTitle'), (
          <input
            value={form.title}
            onChange={(e) => set('title', e.target.value)}
            minLength={3}
            maxLength={200}
            required
            className={inputCls}
          />
        ))}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {field(t('admin.labs.fCategory'), (
            <select
              value={form.category}
              onChange={(e) => set('category', e.target.value)}
              className={`${selectCls} w-full`}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {t(`category.${c}`)}
                </option>
              ))}
            </select>
          ))}
          {field(t('admin.labs.fDifficulty'), (
            <input
              type="number"
              min={1}
              max={5}
              value={form.difficulty}
              onChange={(e) => set('difficulty', e.target.value)}
              required
              className={inputCls}
            />
          ))}
          {field(t('admin.labs.fXp'), (
            <input
              type="number"
              min={50}
              max={1000}
              value={form.xp}
              onChange={(e) => set('xp', e.target.value)}
              required
              className={inputCls}
            />
          ))}
          {field(t('admin.labs.fMaxScore'), (
            <input
              type="number"
              min={1}
              max={100}
              value={form.maxScore}
              onChange={(e) => set('maxScore', e.target.value)}
              required
              className={inputCls}
            />
          ))}
        </div>
        {field(t('admin.labs.fUnlockAt'), (
          <input
            type="datetime-local"
            value={form.unlockAt}
            onChange={(e) => set('unlockAt', e.target.value)}
            required
            className={inputCls}
          />
        ))}
        <div className="flex items-center justify-end gap-3 border-t border-slate-800 pt-4">
          <FeedbackLine value={feedback} />
          <button type="button" onClick={onClose} className={btnCls}>
            {t('common.cancel')}
          </button>
          <button type="submit" disabled={busy} className={btnCls}>
            {busy ? '…' : t('common.save')}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function FlagDialog({ lab, onClose }: { lab: AdminLab; onClose: () => void }) {
  const { t } = useI18n();
  const [flag, setFlag] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reveal = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminLabFlag(lab.id);
      setFlag(res.flag);
    } catch (err) {
      const key = apiErrorKey(err);
      setError(key ? t(key) : t('error.internal'));
    } finally {
      setLoading(false);
    }
  }, [lab.id, t]);

  return (
    <Dialog title={t('admin.labs.viewFlag', { id: lab.id })} onClose={onClose}>
      <p className="mb-4 text-sm text-slate-400">{t('admin.labs.flagWarning')}</p>
      {flag === null && !loading && !error && (
        <button type="button" onClick={() => void reveal()} className={btnCls}>
          <Eye className="h-4 w-4" />
          {t('admin.labs.revealFlag')}
        </button>
      )}
      {loading ? (
        <div className="skeleton h-12" />
      ) : error ? (
        <ErrorBanner message={error} onRetry={() => void reveal()} />
      ) : flag ? (
        <code className="block break-all rounded-xl border border-emerald-900/60 bg-slate-900 px-4 py-3 font-mono text-sm text-emerald-300">
          {flag}
        </code>
      ) : null}
    </Dialog>
  );
}

export function LabsTab() {
  const { t, locale } = useI18n();
  const [page, setPage] = useState(1);
  const [month, setMonth] = useState('');
  const [category, setCategory] = useState('');
  const [state, setState] = useState<'' | 'locked' | 'unlocked'>('');
  const [data, setData] = useState<{ labs: AdminLab[]; total: number; pages: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formLab, setFormLab] = useState<AdminLab | null | 'new'>(null);
  const [flagLab, setFlagLab] = useState<AdminLab | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAdminLabs({
        page,
        pageSize: PAGE_SIZE,
        month: month ? Number(month) : undefined,
        category: category || undefined,
        state: state || undefined,
      });
      setData({ labs: res.labs, total: res.total, pages: res.pages });
    } catch (err) {
      const key = apiErrorKey(err);
      setError(key ? t(key) : t('error.internal'));
    } finally {
      setLoading(false);
    }
  }, [page, month, category, state, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const run = async (lab: AdminLab, fn: () => Promise<unknown>, okMsg: string) => {
    setBusyId(lab.id);
    setFeedback(null);
    try {
      await fn();
      setFeedback({ kind: 'ok', text: okMsg });
      await load();
    } catch (err) {
      const key = apiErrorKey(err);
      setFeedback({ kind: 'err', text: key ? t(key) : t('error.internal') });
    } finally {
      setBusyId(null);
    }
  };

  const months = MONTHS[locale] ?? MONTHS.fr;
  const now = Date.now();

  return (
    <div className="space-y-4">
      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <select
            value={month}
            onChange={(e) => {
              setMonth(e.target.value);
              setPage(1);
            }}
            className={selectCls}
            aria-label={t('admin.labs.filterMonth')}
          >
            <option value="">{t('admin.labs.allMonths')}</option>
            {months.map((m, i) => (
              <option key={i} value={i + 1}>
                {m}
              </option>
            ))}
          </select>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className={selectCls}
            aria-label={t('admin.labs.filterCategory')}
          >
            <option value="">{t('admin.labs.allCategories')}</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(`category.${c}`)}
              </option>
            ))}
          </select>
          <select
            value={state}
            onChange={(e) => {
              setState(e.target.value as '' | 'locked' | 'unlocked');
              setPage(1);
            }}
            className={selectCls}
            aria-label={t('admin.labs.filterState')}
          >
            <option value="">{t('admin.labs.allStates')}</option>
            <option value="unlocked">{t('admin.labs.stateUnlocked')}</option>
            <option value="locked">{t('admin.labs.stateLocked')}</option>
          </select>
          <div className="ml-auto">
            <button type="button" onClick={() => setFormLab('new')} className={smallBtnCls}>
              <Plus className="h-3.5 w-3.5" />
              {t('admin.labs.create')}
            </button>
          </div>
        </div>

        <FeedbackLine value={feedback} />

        {loading ? (
          <div className="space-y-2">
            <div className="skeleton h-10" />
            <div className="skeleton h-10" />
            <div className="skeleton h-10" />
            <div className="skeleton h-10" />
          </div>
        ) : error ? (
          <ErrorBanner message={error} onRetry={() => void load()} />
        ) : data && data.labs.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">{t('admin.labs.empty')}</p>
        ) : data ? (
          <>
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-slate-800 bg-slate-900/80 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">{t('admin.labs.colId')}</th>
                    <th className="px-3 py-2.5">{t('admin.labs.colDate')}</th>
                    <th className="px-3 py-2.5">{t('admin.labs.colTitle')}</th>
                    <th className="px-3 py-2.5">{t('admin.labs.colCategory')}</th>
                    <th className="px-3 py-2.5">{t('admin.labs.colState')}</th>
                    <th className="px-3 py-2.5">{t('admin.labs.colSolves')}</th>
                    <th className="px-3 py-2.5 text-right">{t('admin.labs.colActions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.labs.map((lab) => {
                    const unlocked = new Date(lab.unlockAt).getTime() <= now;
                    return (
                      <tr key={lab.id} className="border-b border-slate-800/80 transition last:border-0 hover:bg-slate-800/40">
                        <td className="px-3 py-2.5 font-mono text-xs text-slate-300">{lab.id}</td>
                        <td className="px-3 py-2.5 font-mono text-xs text-slate-500">
                          {new Date(lab.unlockAt).toLocaleDateString(locale, { timeZone: 'UTC' })}
                        </td>
                        <td className="max-w-[220px] truncate px-3 py-2.5 text-slate-200">{lab.title}</td>
                        <td className="px-3 py-2.5">
                          <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${BADGE[lab.category] ?? 'badge-AUTRES'}`}>
                            {t(`category.${lab.category}`)}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          {unlocked ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-300">
                              <Unlock className="h-3 w-3" />
                              {t('admin.labs.stateUnlocked')}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-700/40 px-2 py-0.5 text-xs font-medium text-slate-400">
                              <KeyRound className="h-3 w-3" />
                              {t('admin.labs.stateLocked')}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-xs text-amber-300">{lab.solves}</td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              title={t('admin.labs.viewFlag')}
                              aria-label={t('admin.labs.viewFlag')}
                              onClick={() => setFlagLab(lab)}
                              className={smallBtnCls}
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title={t('admin.labs.rotateFlag')}
                              aria-label={t('admin.labs.rotateFlag')}
                              disabled={busyId === lab.id}
                              onClick={() =>
                                void run(lab, () => rotateAdminLabFlag(lab.id), t('admin.labs.flagRotated'))
                              }
                              className={smallBtnCls}
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                            </button>
                            {!unlocked && (
                              <button
                                type="button"
                                title={t('admin.labs.unlockNow')}
                                aria-label={t('admin.labs.unlockNow')}
                                disabled={busyId === lab.id}
                                onClick={() =>
                                  void run(lab, () => unlockAdminLab(lab.id), t('admin.labs.unlockedNow'))
                                }
                                className={smallBtnCls}
                              >
                                <Unlock className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              title={t('admin.labs.edit')}
                              aria-label={t('admin.labs.edit')}
                              onClick={() => setFormLab(lab)}
                              className={smallBtnCls}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="pt-3 text-xs text-slate-500">{t('admin.labs.total', { count: data.total })}</p>
            <Pagination page={page} pages={data.pages} onPage={setPage} />
          </>
        ) : null}
      </Card>

      {formLab !== null && (
        <LabFormDialog
          lab={formLab === 'new' ? null : formLab}
          onClose={() => setFormLab(null)}
          onSaved={() => void load()}
        />
      )}
      {flagLab && <FlagDialog lab={flagLab} onClose={() => setFlagLab(null)} />}
    </div>
  );
}
