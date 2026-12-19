import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../context/I18nContext';
import type { Locale } from '../i18n';

const STORAGE_KEY = 'cq365_cookie_consent';

export type CookieConsentState = {
  essential: true;
  preferences: boolean;
  analytics: boolean;
  updatedAt: string;
};

const COPY: Record<
  Locale,
  {
    title: string;
    body: string;
    essentialTitle: string;
    essentialDesc: string;
    prefsTitle: string;
    prefsDesc: string;
    analyticsTitle: string;
    analyticsDesc: string;
    acceptAll: string;
    rejectOptional: string;
    save: string;
    customize: string;
    policyLink: string;
    manage: string;
  }
> = {
  fr: {
    title: 'Cookies et traceurs',
    body: "Nous utilisons uniquement des cookies et stockages strictement nécessaires au fonctionnement du service (session d'authentification, langue, thème, choix de consentement). Aucun cookie publicitaire ni outil d'analyse tiers n'est déposé sans votre accord.",
    essentialTitle: 'Nécessaires',
    essentialDesc:
      "Authentification (jeton de session), sécurité, mémorisation de vos choix de cookies, langue et thème. Requis pour le service.",
    prefsTitle: 'Préférences',
    prefsDesc: 'Mémorisation de la langue et du thème (stockage local du navigateur).',
    analyticsTitle: "Mesure d'audience",
    analyticsDesc: "Aucun outil d'analyse tiers n'est activé pour le moment.",
    acceptAll: 'Tout accepter',
    rejectOptional: 'Nécessaires uniquement',
    save: 'Enregistrer mes choix',
    customize: 'Personnaliser',
    policyLink: 'Politique de confidentialité',
    manage: 'Gérer les cookies',
  },
  en: {
    title: 'Cookies',
    body: 'We only use cookies and storage that are strictly necessary for the service (authentication session, language, theme, consent choice). No advertising cookies or third-party analytics are set without your consent.',
    essentialTitle: 'Essential',
    essentialDesc:
      'Authentication (session token), security, remembering your cookie choices, language and theme. Required for the service.',
    prefsTitle: 'Preferences',
    prefsDesc: 'Language and display theme (browser local storage).',
    analyticsTitle: 'Analytics',
    analyticsDesc: 'No third-party analytics is enabled at this time.',
    acceptAll: 'Accept all',
    rejectOptional: 'Essential only',
    save: 'Save my choices',
    customize: 'Customize',
    policyLink: 'Privacy policy',
    manage: 'Cookie settings',
  },
  de: {
    title: 'Cookies',
    body: 'Wir verwenden nur Cookies und Speicher, die für den Dienst unbedingt erforderlich sind (Anmeldesitzung, Sprache, Theme, Einwilligung). Keine Werbe-Cookies und keine Drittanbieter-Analyse ohne Ihre Zustimmung.',
    essentialTitle: 'Erforderlich',
    essentialDesc:
      'Authentifizierung (Sitzungstoken), Sicherheit, Speichern Ihrer Cookie-Wahl, Sprache und Theme. Für den Dienst erforderlich.',
    prefsTitle: 'Einstellungen',
    prefsDesc: 'Sprache und Anzeige-Theme (lokaler Browser-Speicher).',
    analyticsTitle: 'Analyse',
    analyticsDesc: 'Derzeit ist keine Drittanbieter-Analyse aktiv.',
    acceptAll: 'Alle akzeptieren',
    rejectOptional: 'Nur erforderliche',
    save: 'Auswahl speichern',
    customize: 'Anpassen',
    policyLink: 'Datenschutz',
    manage: 'Cookie-Einstellungen',
  },
};

export function readConsent(): CookieConsentState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CookieConsentState;
    if (parsed && parsed.essential === true) return parsed;
  } catch {
    /* ignore */
  }
  return null;
}

function writeConsent(state: CookieConsentState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  window.dispatchEvent(new CustomEvent('cq365-cookie-consent', { detail: state }));
}

export function CookieConsent() {
  const { locale } = useI18n();
  const c = COPY[locale] ?? COPY.en;
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState(false);
  const [prefs, setPrefs] = useState(true);
  const [analytics, setAnalytics] = useState(false);

  useEffect(() => {
    setOpen(readConsent() === null);
  }, []);

  useEffect(() => {
    function onOpenSettings() {
      const existing = readConsent();
      setPrefs(existing?.preferences ?? true);
      setAnalytics(existing?.analytics ?? false);
      setPanel(true);
      setOpen(true);
    }
    window.addEventListener('cq365-open-cookie-settings', onOpenSettings);
    return () => window.removeEventListener('cq365-open-cookie-settings', onOpenSettings);
  }, []);

  function persist(preferences: boolean, analyticsValue: boolean) {
    writeConsent({
      essential: true,
      preferences,
      analytics: analyticsValue,
      updatedAt: new Date().toISOString(),
    });
    setOpen(false);
    setPanel(false);
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cq-cookie-title"
      className="fixed inset-x-0 bottom-0 z-[100] border-t border-slate-700 bg-slate-950/95 p-4 shadow-2xl backdrop-blur sm:p-5"
    >
      <div className="mx-auto max-w-3xl space-y-3">
        <h2 id="cq-cookie-title" className="font-display text-base font-semibold text-slate-100">
          {c.title}
        </h2>
        <p className="text-sm leading-relaxed text-slate-300">
          {c.body}{' '}
          <Link to="/legal/privacy" className="text-emerald-400 underline-offset-2 hover:underline">
            {c.policyLink}
          </Link>
        </p>

        {panel && (
          <div className="space-y-3 rounded-xl border border-slate-700 bg-slate-900/80 p-3 text-sm">
            <label className="flex cursor-not-allowed items-start gap-3 opacity-90">
              <input type="checkbox" checked disabled className="mt-1" />
              <span>
                <span className="font-medium text-slate-100">{c.essentialTitle}</span>
                <span className="mt-0.5 block text-slate-400">{c.essentialDesc}</span>
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                className="mt-1"
                checked={prefs}
                onChange={(e) => setPrefs(e.target.checked)}
              />
              <span>
                <span className="font-medium text-slate-100">{c.prefsTitle}</span>
                <span className="mt-0.5 block text-slate-400">{c.prefsDesc}</span>
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                className="mt-1"
                checked={analytics}
                onChange={(e) => setAnalytics(e.target.checked)}
              />
              <span>
                <span className="font-medium text-slate-100">{c.analyticsTitle}</span>
                <span className="mt-0.5 block text-slate-400">{c.analyticsDesc}</span>
              </span>
            </label>
          </div>
        )}

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => persist(true, true)}
            className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-500"
          >
            {c.acceptAll}
          </button>
          <button
            type="button"
            onClick={() => persist(false, false)}
            className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-slate-200 hover:border-slate-500"
          >
            {c.rejectOptional}
          </button>
          {!panel ? (
            <button
              type="button"
              onClick={() => setPanel(true)}
              className="rounded-lg px-3 py-2 text-sm text-emerald-400 hover:underline"
            >
              {c.customize}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => persist(prefs, analytics)}
              className="rounded-lg border border-emerald-700/50 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-300 hover:bg-emerald-950/70"
            >
              {c.save}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Footer control to reopen the banner */
export function CookieSettingsButton() {
  const { locale } = useI18n();
  const label = (COPY[locale] ?? COPY.en).manage;
  return (
    <button
      type="button"
      className="hover:text-slate-100"
      onClick={() => window.dispatchEvent(new Event('cq365-open-cookie-settings'))}
    >
      {label}
    </button>
  );
}
