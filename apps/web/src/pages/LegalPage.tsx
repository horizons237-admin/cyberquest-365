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
  'legal.privacy.cookies',
  'legal.privacy.legalBasis',
  'legal.privacy.transfers',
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

/** Fallbacks when a locale key is not yet translated */
const PRIVACY_FALLBACK: Record<string, Record<string, string>> = {
  fr: {
    'legal.privacy.cookies':
      'Cookies : cookies et stockage local strictement nécessaires (session, langue, thème, consentement). Pas de publicité ni d’analytics tiers sans consentement. Vous pouvez modifier votre choix via « Gérer les cookies » en bas de page.',
    'legal.privacy.legalBasis':
      'Bases légales : exécution du contrat (compte et quêtes), intérêt légitime (sécurité) et consentement le cas échéant pour tout traceur non essentiel futur.',
    'legal.privacy.transfers':
      'Hébergement : les données sont traitées sur nos serveurs. En cas de sous-traitant hors UE, des garanties appropriées seront mises en place.',
  },
  en: {
    'legal.privacy.cookies':
      'Cookies: strictly necessary cookies and local storage only (session, language, theme, consent). No ads or third-party analytics without consent. You can change your choice via “Cookie settings” in the footer.',
    'legal.privacy.legalBasis':
      'Legal bases: contract performance (account and quests), legitimate interest (security), and consent where required for any future non-essential trackers.',
    'legal.privacy.transfers':
      'Hosting: data is processed on our servers. If a processor outside the EU is used, appropriate safeguards will apply.',
  },
  de: {
    'legal.privacy.cookies':
      'Cookies: nur unbedingt erforderliche Cookies und lokaler Speicher (Sitzung, Sprache, Theme, Einwilligung). Keine Werbung und keine Drittanbieter-Analyse ohne Einwilligung. Änderung über «Cookie-Einstellungen» in der Fußzeile.',
    'legal.privacy.legalBasis':
      'Rechtsgrundlagen: Vertragserfüllung (Konto und Quests), berechtigtes Interesse (Sicherheit) und ggf. Einwilligung für künftige nicht erforderliche Tracker.',
    'legal.privacy.transfers':
      'Hosting: Daten werden auf unseren Servern verarbeitet. Bei Auftragsverarbeitern außerhalb der EU gelten geeignete Garantien.',
  },
};

function paragraphsFor(kind: LegalKind): string[] {
  if (kind === 'privacy') return PRIVACY_KEYS;
  if (kind === 'rules') return RULES_KEYS;
  return TERMS_KEYS;
}

export function LegalPage() {
  const { t, locale } = useI18n();
  const { kind: raw } = useParams<{ kind: string }>();
  const kind: LegalKind =
    raw === 'privacy' || raw === 'rules' || raw === 'terms' ? raw : 'terms';

  const keys = paragraphsFor(kind);
  const fb = PRIVACY_FALLBACK[locale] ?? PRIVACY_FALLBACK.en;

  function textFor(key: string): string {
    const v = t(key);
    if (v && v !== key) return v;
    return fb[key] ?? key;
  }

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
              <li key={k}>{textFor(k)}</li>
            ))}
          </ol>
        ) : (
          <div className="space-y-4 text-sm leading-relaxed text-slate-300">
            {keys.map((k) => (
              <p key={k} id={k.endsWith('cookies') ? 'cookies' : undefined}>
                {textFor(k)}
              </p>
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
