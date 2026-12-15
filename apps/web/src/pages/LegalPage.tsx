import { Link, useParams } from 'react-router-dom';
import { useI18n } from '../context/I18nContext';

type LegalKind = 'terms' | 'privacy' | 'rules';

const TITLES: Record<LegalKind, string> = {
  terms: 'legal.termsTitle',
  privacy: 'legal.privacyTitle',
  rules: 'legal.rulesTitle',
};

const TERMS_KEYS = [
  'legal.terms.p1',
  'legal.terms.p2',
  'legal.terms.p3',
  'legal.terms.p4',
  'legal.terms.p5',
  'legal.terms.p6',
];

const PRIVACY_KEYS = [
  'legal.privacy.controller',
  'legal.privacy.data',
  'legal.privacy.purpose',
  'legal.privacy.visibility',
  'legal.privacy.retention',
  'legal.privacy.rights',
];

const RULES_KEYS = [
  'legal.rules.p1',
  'legal.rules.p2',
  'legal.rules.p3',
  'legal.rules.p4',
  'legal.rules.p5',
  'legal.rules.p6',
];

function paragraphsFor(kind: LegalKind): string[] {
  if (kind === 'privacy') return PRIVACY_KEYS;
  if (kind === 'rules') return RULES_KEYS;
  return TERMS_KEYS;
}

export function LegalPage() {
  const { t } = useI18n();
  const { kind: raw } = useParams<{ kind: string }>();
  const kind: LegalKind =
    raw === 'privacy' || raw === 'rules' || raw === 'terms' ? raw : 'terms';

  const keys = paragraphsFor(kind);

  return (
    <article className="mx-auto max-w-2xl">
      <Link to="/" className="mb-4 inline-block text-sm text-emerald-400 hover:underline">
        ← {t('legal.back')}
      </Link>

      <h1 className="mb-6 font-display text-2xl font-semibold text-slate-100">
        {t(TITLES[kind])}
      </h1>

      <div className="space-y-4 rounded-xl border border-slate-800 bg-cq-panel px-5 py-6">
        {kind === 'terms' || kind === 'rules' ? (
          <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed text-slate-300">
            {keys.map((k) => (
              <li key={k}>{t(k)}</li>
            ))}
          </ol>
        ) : (
          <div className="space-y-4 text-sm leading-relaxed text-slate-300">
            {keys.map((k) => (
              <p key={k}>{t(k)}</p>
            ))}
          </div>
        )}
      </div>

      <nav className="mt-8 flex flex-wrap gap-4 text-sm text-slate-500">
        <Link to="/legal/terms" className="hover:text-emerald-400">
          {t('nav.terms')}
        </Link>
        <Link to="/legal/privacy" className="hover:text-emerald-400">
          {t('nav.privacy')}
        </Link>
        <Link to="/legal/rules" className="hover:text-emerald-400">
          {t('nav.rules')}
        </Link>
      </nav>
    </article>
  );
}
