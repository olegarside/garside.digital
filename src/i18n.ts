// Two audiences, two languages: the German site (DACH, default, no prefix) and an English site for clients in
// Canada under /en-ca/. The English pages are their own audience, not a translation of every German page:
// only the pages listed in `alternates` exist in both languages, and only those get hreflang links.
// The German pages never mention Canada; the only hint for English-speaking visitors is LangHint.astro.

export type Lang = 'de' | 'en';

export const enPrefix = '/en-ca/';
export const langOf = (path: string): Lang => (path.startsWith(enPrefix) ? 'en' : 'de');
export const htmlLang = { de: 'de', en: 'en-CA' } as const;
export const ogLocale = { de: 'de_DE', en: 'en_CA' } as const;
export const homeOf = (lang: Lang) => (lang === 'en' ? enPrefix : '/');

/** German path → English (Canada) path, for pages that exist in both languages. */
export const alternates: Record<string, string> = {
  '/': '/en-ca/',
  '/web-analytics-beratung/': '/en-ca/web-analytics-consulting/',
  '/seo-beratung/': '/en-ca/seo-consulting/',
  '/seo-beratung/seo-analysen/': '/en-ca/seo-audits/',
  '/kontakt/': '/en-ca/contact/',
  '/ueber-mich/': '/en-ca/about/',
  '/datenschutz/': '/en-ca/privacy/',
  '/impressum/': '/en-ca/legal-notice/',
};
const reverse = Object.fromEntries(Object.entries(alternates).map(([de, en]) => [en, de]));

/** The same page in the other language, or undefined if there is none. */
export const counterpart = (path: string): string | undefined => (langOf(path) === 'en' ? reverse[path] : alternates[path]);

/** hreflang links of a page: both languages plus x-default (German), or none for single-language pages. */
export function hreflang(path: string): { lang: string; path: string }[] {
  const other = counterpart(path);
  if (!other) return [];
  const de = langOf(path) === 'de' ? path : other;
  const en = langOf(path) === 'en' ? path : other;
  return [{ lang: 'de', path: de }, { lang: 'en-CA', path: en }, { lang: 'x-default', path: de }];
}

/** Interface texts shared by both sites. Page content lives with the pages. */
export const ui = {
  de: {
    skip: 'Zum Inhalt springen',
    home: 'Startseite',
    menuOpen: 'Menü öffnen',
    menuClose: 'Menü schließen',
    mainNav: 'Hauptmenü',
    cta: 'Kostenlose Analyse',
    themeDark: 'Dunkles Design einschalten',
    themeLight: 'Helles Design einschalten',
    themeTitle: 'Design wechseln',
    prev: 'Zurück',
    next: 'Weiter',
    goTo: 'Zu Element',
    reviews: 'Kundenstimmen',
    industries: 'Branchen',
    related: 'Passende Leistungen',
    faq: 'Häufige Fragen',
    updated: 'Stand dieser Seite:',
    dateLocale: 'de-DE',
    translated: '',
    footerAbout: 'Ich bin ein Web Analytics Experte und SEO Freelancer mit Fokus auf Transparenz, Genauigkeit und Verständlichkeit.',
    footerMore: 'Mehr über mich',
    footerServices: 'Dienstleistungen',
    footerContact: 'Kontakt',
    email: 'E-Mail',
    legalNav: 'Rechtliches',
    imprint: 'Impressum',
    privacy: 'Datenschutzerklärung',
    cookies: 'Cookie-Einstellungen',
    cookieHash: '#cookie-einstellungen',
  },
  en: {
    skip: 'Skip to content',
    home: 'Home',
    menuOpen: 'Open menu',
    menuClose: 'Close menu',
    mainNav: 'Main menu',
    cta: 'Free assessment',
    themeDark: 'Switch to dark mode',
    themeLight: 'Switch to light mode',
    themeTitle: 'Change theme',
    prev: 'Previous',
    next: 'Next',
    goTo: 'Go to item',
    reviews: 'Client reviews',
    industries: 'Industries',
    related: 'Related services',
    faq: 'Frequently asked questions',
    updated: 'Last updated:',
    dateLocale: 'en-CA',
    translated: 'Translated from German',
    footerAbout: 'Freelance web analytics and SEO consultant. Clear data, honest advice, no jargon.',
    footerMore: 'More about me',
    footerServices: 'Services',
    footerContact: 'Contact',
    email: 'Email',
    legalNav: 'Legal',
    imprint: 'Legal notice',
    privacy: 'Privacy policy',
    cookies: 'Cookie settings',
    cookieHash: '#cookie-settings',
  },
} as const;

export const t = (path: string) => ui[langOf(path)];
