import { FormEvent, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { useAuth } from '../context/AuthContext';
import * as api from '../api/client';
import type { Lab } from '../types';

interface LabModalProps {
  lab: Lab;
  onClose: () => void;
  onSubmitted: (labId: string, score: number, xpEarned: number) => void;
}

export function LabModal({ lab, onClose, onSubmitted }: LabModalProps) {
  const { t } = useI18n();
  const { user, refreshMe } = useAuth();
  const [flag, setFlag] = useState('');
  const [claimedScore, setClaimedScore] = useState(100);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setBusy(true);
    try {
      const res = await api.submitLab(lab.id, flag || undefined, claimedScore);
      await refreshMe();
      onSubmitted(lab.id, res.submission.score, res.submission.xpEarned);
      onClose();
    } catch (err) {
      const key = (err as Error & { apiError?: { messageKey: string } })?.apiError?.messageKey;
      setError(key ? t(key) : t('error.internal'));
    } finally {
      setBusy(false);
    }
  }

  const isDone = lab.state === 'completed';

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lab-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-700 bg-cq-panel shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <p className="font-mono text-xs text-emerald-400">{lab.id}</p>
            <h2 id="lab-modal-title" className="font-display text-lg font-semibold text-slate-100">
              {lab.title}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            aria-label={t('common.close')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div className="flex flex-wrap gap-2 text-xs">
            <span
              className={`rounded-md border px-2 py-0.5 ${
                (
                  {
                    WEB: 'badge-WEB',
                    IA_LLM: 'badge-IA_LLM',
                    AGENTS: 'badge-AGENTS',
                    CICD: 'badge-CICD',
                    CLOUD: 'badge-CLOUD',
                    CRYPTO_RESEAU: 'badge-CRYPTO_RESEAU',
                    AUTRES: 'badge-AUTRES',
                  } as Record<string, string>
                )[lab.category] ?? 'badge-AUTRES'
              }`}
            >
              {t(`category.${lab.category}`)}
            </span>
            <span className="rounded-md border border-slate-600 px-2 py-0.5 text-slate-300">
              {t('calendar.difficulty')}: {lab.difficulty}/5
            </span>
            <span className="rounded-md border border-slate-600 px-2 py-0.5 text-slate-300">
              {lab.xp} {t('calendar.xp')}
            </span>
          </div>

          {lab.description && (
            <p className="text-sm leading-relaxed text-slate-300">{lab.description}</p>
          )}

          {lab.theory && (
            <div className="rounded-xl border border-slate-700 bg-slate-900/50 px-4 py-3 text-sm leading-relaxed text-slate-300 whitespace-pre-wrap">
              {lab.theory}
            </div>
          )}

          {isDone ? (
            <div className="rounded-xl border border-emerald-800/50 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-200">
              {t('calendar.completed')} — {t('calendar.score')}: {lab.score}/{lab.maxScore} · +
              {lab.xpEarned} {t('calendar.xp')}
            </div>
          ) : user ? (
            <form onSubmit={onSubmit} className="space-y-3">
              {error && (
                <div role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">
                  {error}
                </div>
              )}
              <div>
                <label htmlFor="flag" className="mb-1 block text-sm text-slate-400">
                  {t('calendar.flag')}
                </label>
                <input
                  id="flag"
                  value={flag}
                  onChange={(e) => setFlag(e.target.value)}
                  placeholder="CQ365{…}"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-sm text-slate-100"
                />
              </div>
              <div>
                <label htmlFor="score" className="mb-1 block text-sm text-slate-400">
                  {t('calendar.score')} (0–{lab.maxScore})
                </label>
                <input
                  id="score"
                  type="number"
                  min={0}
                  max={lab.maxScore}
                  value={claimedScore}
                  onChange={(e) => setClaimedScore(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-emerald-600 py-2.5 font-medium text-white hover:bg-emerald-500 disabled:opacity-60"
              >
                {busy ? t('common.loading') : t('calendar.submit')}
              </button>
            </form>
          ) : (
            <p className="text-sm text-slate-400">
              <a href="/login" className="text-emerald-400 hover:underline">
                {t('nav.login')}
              </a>{' '}
              — {t('auth.loginTitle')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
