import { ReactNode, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useI18n } from '../../../context/I18nContext';

/** Extract the i18n messageKey from an API error, if any. */
export function apiErrorKey(error: unknown): string | undefined {
  return (error as Error & { apiError?: { messageKey: string } })?.apiError?.messageKey;
}

export const inputCls =
  'min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-slate-100 placeholder:text-slate-600 focus:border-emerald-600 focus:outline-none';

export const selectCls =
  'rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-200 focus:border-emerald-600 focus:outline-none';

export const btnCls =
  'shrink-0 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-emerald-600 hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-700 disabled:hover:text-slate-200';

export const dangerBtnCls =
  'shrink-0 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-red-600';

export const smallBtnCls =
  'inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-emerald-600 hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-700 disabled:hover:text-slate-300';

export const smallDangerBtnCls =
  'inline-flex items-center gap-1.5 rounded-lg border border-red-900/70 px-2.5 py-1.5 text-xs font-medium text-red-300 transition hover:border-red-500 hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-red-900/70 disabled:hover:text-red-300';

export function Card({ title, children, danger }: { title?: string; children: ReactNode; danger?: boolean }) {
  return (
    <section
      className={`rounded-2xl border bg-cq-panel p-5 sm:p-6 ${danger ? 'border-red-900/60' : 'border-slate-800'}`}
    >
      {title && (
        <h2 className={`mb-4 font-display text-lg font-semibold ${danger ? 'text-red-300' : 'text-slate-100'}`}>
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useI18n();
  return (
    <div
      role="alert"
      className="flex items-center justify-between rounded-lg bg-red-500/10 px-4 py-3 text-sm text-red-300"
    >
      <span>{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="rounded px-2 py-1 text-red-200 hover:bg-red-500/20">
          {t('common.retry')}
        </button>
      )}
    </div>
  );
}

export function FeedbackLine({ value }: { value: { kind: 'ok' | 'err'; text: string } | null }) {
  if (!value) return null;
  return (
    <p
      role={value.kind === 'err' ? 'alert' : 'status'}
      className={`mt-2 text-sm ${value.kind === 'err' ? 'text-red-300' : 'text-emerald-300'}`}
    >
      {value.text}
    </p>
  );
}

export function Pagination({
  page,
  pages,
  onPage,
}: {
  page: number;
  pages: number;
  onPage: (page: number) => void;
}) {
  const { t } = useI18n();
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 pt-4">
      <button
        type="button"
        onClick={() => onPage(page - 1)}
        disabled={page <= 1}
        className={smallBtnCls}
        aria-label={t('admin.pagePrev')}
      >
        <ChevronLeft className="h-3.5 w-3.5" />
        {t('admin.pagePrev')}
      </button>
      <span className="font-mono text-xs text-slate-400">
        {t('admin.pageOf', { page, pages })}
      </span>
      <button
        type="button"
        onClick={() => onPage(page + 1)}
        disabled={page >= pages}
        className={smallBtnCls}
        aria-label={t('admin.pageNext')}
      >
        {t('admin.pageNext')}
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

/** Modal dialog with Escape-to-close and backdrop click, matching LabModal. */
export function Dialog({
  title,
  onClose,
  children,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const { t } = useI18n();
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`max-h-[90vh] w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} overflow-y-auto rounded-2xl border border-slate-700 bg-cq-panel shadow-2xl`}
      >
        <div className="flex items-start justify-between border-b border-slate-800 px-5 py-4">
          <h2 className="font-display text-lg font-semibold text-slate-100">{title}</h2>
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
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

/**
 * Typed-confirmation form (same pattern as ProfilePage deleteAccount):
 * the user must type the exact word before the button enables.
 */
export function TypedConfirm({
  label,
  confirmWord,
  buttonLabel,
  busy,
  onConfirm,
  feedback,
}: {
  label: string;
  confirmWord: string;
  buttonLabel: string;
  busy: boolean;
  onConfirm: (word: string) => void;
  feedback: { kind: 'ok' | 'err'; text: string } | null;
}) {
  const [value, setValue] = useState('');
  const ok = value.trim().toLowerCase() === confirmWord.toLowerCase();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok) return;
        onConfirm(value.trim());
      }}
    >
      <label className="mb-1.5 block text-sm font-medium text-slate-300">{label}</label>
      <div className="flex gap-3">
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoComplete="off"
          className={inputCls}
        />
        <button type="submit" disabled={!ok || busy} className={dangerBtnCls}>
          {busy ? '…' : buttonLabel}
        </button>
      </div>
      <FeedbackLine value={feedback} />
    </form>
  );
}
