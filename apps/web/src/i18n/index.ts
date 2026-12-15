import fr from './locales/fr.json';
import en from './locales/en.json';
import de from './locales/de.json';

export type Locale = 'fr' | 'en' | 'de';

export const LOCALES: Locale[] = ['fr', 'en', 'de'];

export const LOCALE_LABELS: Record<Locale, string> = {
  fr: 'Français',
  en: 'English',
  de: 'Deutsch',
};

const catalogs: Record<Locale, Record<string, unknown>> = { fr, en, de };

function getNested(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object' && key in (acc as object)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

/** Simple i18n without external dep — supports {{var}} interpolation */
export function createT(locale: Locale) {
  const catalog = catalogs[locale] ?? catalogs.fr;

  return function t(key: string, params?: Record<string, string | number>): string {
    let value = getNested(catalog as Record<string, unknown>, key);
    if (typeof value !== 'string') {
      value = getNested(catalogs.en as Record<string, unknown>, key);
      if (typeof value !== 'string') return key;
    }
    if (!params) return value;
    return value.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
      params[name] !== undefined ? String(params[name]) : `{{${name}}}`
    );
  };
}

export function detectLocale(): Locale {
  const stored = localStorage.getItem('cq365_locale') as Locale | null;
  if (stored && LOCALES.includes(stored)) return stored;
  const nav = (navigator.language || 'en').slice(0, 2) as Locale;
  return LOCALES.includes(nav) ? nav : 'en';
}
