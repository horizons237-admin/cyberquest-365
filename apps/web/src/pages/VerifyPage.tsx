import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { verifyCertificate } from '../api/client';
import { useI18n } from '../context/I18nContext';
import type { Certificate } from '../types';

/**
 * Public certificate verification page — /verify/:code.
 * Anyone can open it (no login) to check a certificate's authenticity.
 */
export function VerifyPage() {
  const { code = '' } = useParams();
  const { t } = useI18n();
  const [state, setState] = useState<'loading' | 'valid' | 'invalid'>('loading');
  const [certificate, setCertificate] = useState<Certificate | null>(null);

  useEffect(() => {
    let cancelled = false;
    setState('loading');
    verifyCertificate(code)
      .then((data) => {
        if (cancelled) return;
        setCertificate(data.certificate);
        setState('valid');
      })
      .catch(() => {
        if (!cancelled) setState('invalid');
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  if (state === 'loading') {
    return <div className="skeleton mx-auto h-64 max-w-2xl" />;
  }

  if (state === 'invalid' || !certificate) {
    return (
      <div className="mx-auto max-w-md space-y-4 text-center">
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-8">
          <p className="text-4xl" aria-hidden>
            ✕
          </p>
          <h1 className="mt-4 font-display text-xl font-semibold text-red-300">
            {t('verify.invalidTitle')}
          </h1>
          <p className="mt-2 text-sm text-slate-400">{t('verify.invalidText')}</p>
          <p className="mt-4 break-all font-mono text-xs text-slate-500">{code}</p>
        </div>
        <Link to="/" className="text-sm text-emerald-400 hover:underline">
          ← {t('verify.backHome')}
        </Link>
      </div>
    );
  }

  const year = certificate.year;
  const gradeLabel = t(`grade.${certificate.gradeId}`);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
        <p className="text-3xl" aria-hidden>
          ✓
        </p>
        <div>
          <h1 className="font-display text-lg font-semibold text-emerald-300">
            {t('verify.validTitle')}
          </h1>
          <p className="text-sm text-slate-400">{t('verify.validText')}</p>
        </div>
      </div>

      <div className="rounded-xl border border-emerald-500/40 bg-white px-8 py-10 text-slate-900 shadow-xl">
        <div className="text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-700">
            CyberQuest 365 · {year}
          </p>
          <h2 className="mt-4 font-display text-2xl font-bold tracking-tight text-slate-900">
            {t('certificate.title')}
          </h2>
          <p className="mt-6 text-xs uppercase tracking-wide text-slate-500">
            {t('certificate.awardedTo')}
          </p>
          <p className="mt-1 font-display text-xl font-semibold text-emerald-800">
            {certificate.certificateName || certificate.pseudo}
          </p>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-slate-600">
            {t('certificate.forSolving')}
          </p>

          <div className="mx-auto mt-8 grid max-w-lg grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <p className="font-mono text-lg font-bold text-slate-900">
                {certificate.labsCompleted}/365
              </p>
              <p className="text-[10px] uppercase text-slate-500">{t('certificate.labsSolved')}</p>
            </div>
            <div>
              <p className="font-mono text-lg font-bold text-slate-900">
                {certificate.totalXp.toLocaleString()}
              </p>
              <p className="text-[10px] uppercase text-slate-500">{t('certificate.xp')}</p>
            </div>
            <div>
              <p className="font-mono text-lg font-bold text-slate-900">
                {certificate.avgScore != null ? certificate.avgScore : '—'}
              </p>
              <p className="text-[10px] uppercase text-slate-500">{t('profile.avgScore')}</p>
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">{gradeLabel}</p>
              <p className="text-[10px] uppercase text-slate-500">{t('certificate.grade')}</p>
            </div>
          </div>

          <div className="mx-auto mt-10 max-w-md border-t border-slate-200 pt-4">
            <p className="text-[10px] uppercase tracking-widest text-slate-400">
              {t('verify.number')}
            </p>
            <p className="mt-1 break-all font-mono text-sm font-semibold text-slate-800">
              {certificate.code}
            </p>
            <p className="mt-3 text-[10px] text-slate-400">
              {t('verify.issued')}{' '}
              {new Date(certificate.issuedAt).toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </p>
          </div>
        </div>
      </div>

      <div className="text-center">
        <Link to="/" className="text-sm text-emerald-400 hover:underline">
          ← {t('verify.backHome')}
        </Link>
      </div>
    </div>
  );
}
