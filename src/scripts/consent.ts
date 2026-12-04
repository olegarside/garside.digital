// Own consent manager: stores the decision, sends Google Consent Mode v2 updates and keeps the UI in sync.
// The Consent Mode default (everything denied) and the update for returning visitors run inline in Base.astro's
// <head>, before GTM loads. GTM runs in Basic Consent Mode: every Google tag requires analytics_storage, so nothing
// is sent to Google before consent; once granted, GTM fires the tags that were waiting for it.
import { consentStorageKey, consentVersion } from '../data/consent';

interface Decision { v: number; ts: number; statistics: boolean }
type W = Window & {
  dataLayer: unknown[];
  gtag: (...args: unknown[]) => void;
  __gdConsent?: Decision | null;
  __gdGtmFallback?: () => void;
};
const w = window as unknown as W;
const html = document.documentElement;
const en = html.lang.startsWith('en');

/** Removes Google Analytics cookies on this host and its parent domains (after a withdrawal). */
function deleteAnalyticsCookies() {
  const parts = location.hostname.split('.');
  const domains = [''];
  for (let i = 0; i < parts.length - 1; i++) domains.push('; domain=.' + parts.slice(i).join('.'));
  document.cookie.split(';').map((c) => c.split('=')[0].trim())
    .filter((n) => /^(_ga|_gid|_gat|_gcl)/.test(n))
    .forEach((n) => domains.forEach((d) => (document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d}`)));
}

function sync() {
  const d = w.__gdConsent;
  document.querySelectorAll<HTMLInputElement>('#cmp-settings input[name=statistics]').forEach((i) => (i.checked = !!d?.statistics));
  document.querySelectorAll<HTMLElement>('[data-consent-status]').forEach((el) => {
    el.textContent = en
      ? !d ? 'No choice made yet.' : `Your choice of ${new Date(d.ts).toLocaleDateString('en-CA')}: statistics ${d.statistics ? 'allowed' : 'rejected'}.`
      : !d ? 'Noch keine Auswahl getroffen.' : `Aktuelle Auswahl vom ${new Date(d.ts).toLocaleDateString('de-DE')}: Statistik ${d.statistics ? 'erlaubt' : 'abgelehnt'}.`;
  });
}

function decide(statistics: boolean) {
  const before = w.__gdConsent;
  const d: Decision = { v: consentVersion, ts: Date.now(), statistics };
  try { localStorage.setItem(consentStorageKey, JSON.stringify(d)); } catch { /* private mode: decision lasts for this page */ }
  w.__gdConsent = d;
  html.removeAttribute('data-consent');
  (document.getElementById('cmp-settings') as HTMLDialogElement | null)?.close();

  w.gtag('consent', 'update', { analytics_storage: statistics ? 'granted' : 'denied' });
  w.dataLayer.push({ event: 'consent_update', consent_analytics: statistics ? 'granted' : 'denied', consent_version: consentVersion });
  if (statistics) w.__gdGtmFallback?.();
  sync();

  // Withdrawal: delete the cookies and reload, so tags that already ran on this page stop completely.
  if (before?.statistics && !statistics) {
    deleteAnalyticsCookies();
    location.reload();
  }
}

export function openConsentSettings() {
  sync();
  const dlg = document.getElementById('cmp-settings') as HTMLDialogElement | null;
  if (dlg && !dlg.open) dlg.showModal();
}

export function initConsent() {
  sync();
  document.addEventListener('click', (e) => {
    const t = e.target as Element;
    const btn = t.closest?.<HTMLElement>('button[data-consent]');
    if (btn) {
      const a = btn.dataset.consent;
      if (a === 'accept') decide(true);
      else if (a === 'reject') decide(false);
      else if (a === 'save') decide(!!document.querySelector<HTMLInputElement>('#cmp-settings input[name=statistics]')?.checked);
      return;
    }
    if (t.closest?.('[data-consent-open], a[href$="#cookie-einstellungen"], a[href$="#cookie-settings"]')) {
      e.preventDefault();
      openConsentSettings();
    }
  });
  // Deep link (e.g. from the privacy policy or an e-mail): /#cookie-einstellungen opens the settings.
  if (location.hash === '#cookie-einstellungen' || location.hash === '#cookie-settings') openConsentSettings();
}
