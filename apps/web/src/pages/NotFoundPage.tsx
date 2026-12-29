import { Link } from 'react-router-dom';
import { useI18n } from '../context/I18nContext';

export function NotFoundPage() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <p className="font-mono text-sm text-emerald-400">404</p>
      <h1 className="mt-2 font-display text-2xl font-semibold text-slate-100">
        {t('error.notFoundTitle') !== 'error.notFoundTitle'
          ? t('error.notFoundTitle')
          : 'Page introuvable'}
      </h1>
      <p className="mt-3 text-sm text-slate-400">
        {t('error.notFoundBody') !== 'error.notFoundBody'
          ? t('error.notFoundBody')
          : 'Cette adresse n’existe pas ou a été déplacée.'}
      </p>
      <Link
        to="/"
        className="mt-8 inline-block rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500"
      >
        {t('legal.back') !== 'legal.back' ? t('legal.back') : 'Accueil'}
      </Link>
    </div>
  );
}
