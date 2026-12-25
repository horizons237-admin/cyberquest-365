import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { issueCertificate } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import type { Certificate } from '../types';

const UNLOCK_MIN = 100;
const TOTAL_LABS = 365;

export function CertificatePage() {
  const { user, stats, loading } = useAuth();
  const { t } = useI18n();
  const year = new Date().getUTCFullYear();
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [issuing, setIssuing] = useState(false);
  const [issueError, setIssueError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (loading) {
    return <div className="skeleton mx-auto h-96 max-w-2xl" />;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const labsDone = stats?.labsCompleted ?? 0;
  const totalXp = stats?.totalXp ?? 0;
  const avgScore = stats?.avgScore;
  const gradeLabel = stats?.grade ? t(stats.grade.labelKey) : t('grade.novice');
  const unlocked = labsDone >= UNLOCK_MIN;
  const progressPct = Math.min(100, Math.round((labsDone / TOTAL_LABS) * 100));
  /** Always show a specimen card; real code only after issue. */
  const specimenCode = 'SPECIMEN-DEMO';
  const displayCode = certificate?.code ?? specimenCode;
  const displayVerify = certificate?.verifyUrl ?? '';
  const specimenHintRaw = t('certificate.specimenHint', { min: UNLOCK_MIN });
  const specimenHint =
    !specimenHintRaw ||
    specimenHintRaw === 'certificate.specimenHint' ||
    specimenHintRaw.startsWith('certificate.')
      ? `Specimen preview — official certificate after ${UNLOCK_MIN} quests.`
      : specimenHintRaw;

  async function handleIssue() {
    setIssuing(true);
    setIssueError(null);
    try {
      const data = await issueCertificate();
      setCertificate(data.certificate);
    } catch (err) {
      const apiError = (err as Error & { apiError?: { messageKey: string; details?: unknown } })
        ?.apiError;
      const details =
        apiError?.details && typeof apiError.details === 'object'
          ? (apiError.details as Record<string, string | number>)
          : undefined;
      setIssueError(apiError?.messageKey ? t(apiError.messageKey, details) : t('error.internal'));
    } finally {
      setIssuing(false);
    }
  }

  function handlePrint() {
    window.print();
  }

  async function handleCopy() {
    if (!certificate) return;
    try {
      await navigator.clipboard.writeText(certificate.verifyUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="print:hidden">
        <Link to="/profile" className="inline-block text-sm text-emerald-400 hover:underline">
          ← {t('certificate.back')}
        </Link>

        <div className="mt-4">
          <h1 className="font-display text-2xl font-semibold text-slate-100">
            {t('certificate.title')}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{t('certificate.subtitle')}</p>
        </div>

        <section className="mt-6 rounded-xl border border-slate-800 bg-slate-900/60 p-5">
          <p className="text-sm text-slate-300">
            {t('certificate.progress', { done: labsDone })}
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="mt-3 text-sm text-slate-400">
            {unlocked
              ? t('certificate.unlocked')
              : t('certificate.unlockHint', { min: UNLOCK_MIN })}
          </p>

          {unlocked && !certificate && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleIssue}
                disabled={issuing}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                {issuing ? t('common.loading') : t('certificate.issue')}
              </button>
              <span className="text-xs text-slate-500">{t('certificate.issueHint')}</span>
            </div>
          )}

          {issueError && (
            <p className="mt-3 text-sm text-rose-400" role="alert">
              {issueError}
            </p>
          )}

          {certificate && (
            <div className="mt-4 space-y-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4">
              <div>
                <p className="text-xs uppercase tracking-widest text-slate-500">
                  {t('certificate.code')}
                </p>
                <p className="mt-1 font-mono text-sm font-semibold text-emerald-300">
                  {certificate.code}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="rounded-lg border border-slate-600 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800"
                >
                  {t('certificate.download')}
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="rounded-lg border border-slate-600 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800"
                >
                  {copied ? t('friends.copied') : t('certificate.copyVerify')}
                </button>
                <span className="text-xs text-slate-500">{t('certificate.printHint')}</span>
              </div>
              <p className="text-xs text-slate-500">
                {t('certificate.verifyLink')}{' '}
                <a
                  href={certificate.verifyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-emerald-400 hover:underline"
                >
                  {certificate.verifyUrl}
                </a>
              </p>
            </div>
          )}
        </section>

        <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-slate-500">
          {t('certificate.specimen')}
        </p>
        {!unlocked && <p className="mt-1 text-sm text-slate-400">{specimenHint}</p>}
      </div>

      <div
        id="cq-certificate"
        className={`relative overflow-hidden rounded-xl border bg-white px-8 py-10 text-slate-900 shadow-xl print:rounded-none print:border-0 print:shadow-none ${
          unlocked ? 'border-emerald-500/40' : 'border-slate-300 opacity-90'
        }`}
      >
        {!unlocked && (
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center print:hidden"
            aria-hidden
          >
            <span className="rotate-[-18deg] select-none text-5xl font-bold tracking-widest text-slate-200/90">
              SPECIMEN
            </span>
          </div>
        )}

        <div className="relative text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-700">
            CyberQuest 365 · {year}
          </p>
          <h2 className="mt-4 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {t('certificate.title')}
          </h2>
          <p className="mt-6 text-xs uppercase tracking-wide text-slate-500">
            {t('certificate.awardedTo')}
          </p>
          <p className="mt-1 font-display text-xl font-semibold text-emerald-800">
            {user.certificateName || user.pseudo}
          </p>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-slate-600">
            {t('certificate.forSolving')}
          </p>

          <div className="mx-auto mt-8 grid max-w-lg grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <p className="font-mono text-lg font-bold text-slate-900">
                {labsDone}/{TOTAL_LABS}
              </p>
              <p className="text-[10px] uppercase text-slate-500">
                {t('certificate.labsSolved')}
              </p>
            </div>
            <div>
              <p className="font-mono text-lg font-bold text-slate-900">
                {totalXp.toLocaleString()}
              </p>
              <p className="text-[10px] uppercase text-slate-500">{t('certificate.xp')}</p>
            </div>
            <div>
              <p className="font-mono text-lg font-bold text-slate-900">
                {avgScore != null ? avgScore : '—'}
              </p>
              <p className="text-[10px] uppercase text-slate-500">{t('profile.avgScore')}</p>
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">{gradeLabel}</p>
              <p className="text-[10px] uppercase text-slate-500">{t('certificate.grade')}</p>
            </div>
          </div>

          <div className="mt-10">
            <p className="text-[10px] uppercase tracking-widest text-slate-400">
              {t('certificate.code')}
            </p>
            <p className="mt-1 break-all font-mono text-sm font-semibold text-slate-800">
              {displayCode}
            </p>
            <p className="mt-3 break-all text-[10px] text-slate-400 print:text-slate-500">
              {t('certificate.verify')}
              {displayVerify ? ` · ${displayVerify}` : ` · ${specimenHint}`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
