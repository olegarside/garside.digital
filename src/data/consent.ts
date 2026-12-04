// Consent configuration: single source of truth for the banner, the settings dialog and the list on /datenschutz/.
// The texts shown to visitors live here, so Git history documents exactly what was shown when
// (DSK-Orientierungshilfe Digitale Dienste, Rz. 85: keep the information that was displayed).
//
// Change a service or a purpose → bump `version`. Everyone is then asked again (DSK OH, Rz. 63).

export const consentVersion = 1;
/** Re-ask after this many days even without changes. */
export const consentMaxAgeDays = 365;
/** localStorage key. Holds only the decision (version, date, categories), no user ID (DSK OH, Rz. 84). */
export const consentStorageKey = 'gd_consent';

export interface Service {
  name: string;
  provider: string;
  purpose: string;
  data: string;
  storage: string;
  legal: string;
  transfer: string;
  privacy?: string;
}

export interface Category {
  id: 'necessary' | 'statistics';
  label: string;
  description: string;
  required?: boolean;
  services: Service[];
}

const google = 'Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland (Mutterkonzern: Google LLC, USA)';

export const categories: Category[] = [
  {
    id: 'necessary',
    label: 'Notwendig',
    required: true,
    description:
      'Für den Betrieb und die Sicherheit der Website technisch erforderlich. Diese Dienste lassen sich nicht abwählen.',
    services: [
      {
        name: 'Einwilligungs-Speicher',
        provider: 'Ole Garside (Betreiber dieser Website)',
        purpose: 'Speichert die Auswahl im Einwilligungsbanner, damit er nicht bei jedem Seitenaufruf erneut erscheint.',
        data: 'Version des Banners, Datum der Entscheidung, gewählte Kategorien. Keine Nutzer-ID.',
        storage: 'localStorage „gd_consent“, 12 Monate oder bis zur Änderung',
        legal: '§ 25 Abs. 2 Nr. 2 TDDDG; Art. 6 Abs. 1 lit. c DSGVO i. V. m. Art. 7 Abs. 1 DSGVO (Nachweis der Einwilligung)',
        transfer: 'Keine. Die Daten bleiben im Browser.',
      },
      {
        name: 'Cloudflare (Hosting und Auslieferung)',
        provider: 'Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, USA',
        purpose: 'Auslieferung der Website, Schutz vor Angriffen und Überlastung.',
        data: 'IP-Adresse, Zeitpunkt, aufgerufene Seite, Browser-Informationen (Server-Logfiles).',
        storage: 'Keine Cookies durch diese Website. Logdaten bei Cloudflare nach deren Löschfristen.',
        legal: 'Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einer sicheren, schnellen Website)',
        transfer: 'USA möglich; Cloudflare ist unter dem EU-US Data Privacy Framework zertifiziert (Art. 45 DSGVO).',
        privacy: 'https://www.cloudflare.com/de-de/privacypolicy/',
      },
      {
        name: 'Cloudflare Turnstile (Spamschutz Kontaktformular)',
        provider: 'Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, USA',
        purpose:
          'Unterscheidet Menschen von Bots, damit über das Kontaktformular kein Spam ankommt. Wird erst geladen, wenn das Formular benutzt wird.',
        data: 'IP-Adresse, Browser- und Geräteeigenschaften, Interaktionssignale.',
        storage: 'Keine Cookies zu Analyse- oder Werbezwecken.',
        legal: '§ 25 Abs. 2 Nr. 2 TDDDG; Art. 6 Abs. 1 lit. f DSGVO (Schutz des aktiv genutzten Kontaktformulars)',
        transfer: 'USA möglich; Cloudflare ist unter dem EU-US Data Privacy Framework zertifiziert (Art. 45 DSGVO).',
        privacy: 'https://www.cloudflare.com/de-de/turnstile-privacy-policy/',
      },
    ],
  },
  {
    id: 'statistics',
    label: 'Statistik',
    description:
      'Hilft zu verstehen, wie die Website genutzt wird (z. B. aufgerufene Seiten, Klicks auf Buttons, abgeschickte Anfragen), um Inhalte und Angebot zu verbessern.',
    services: [
      {
        name: 'Google Analytics 4',
        provider: google,
        purpose:
          'Reichweitenmessung und Auswertung der Nutzung (Seitenaufrufe, Scrolltiefe, Klicks, Formular-Interaktionen). Keine Werbung, keine Personalisierung.',
        data: 'Pseudonyme Kennung, gekürzte bzw. nicht gespeicherte IP-Adresse, aufgerufene Seiten, Interaktionen, Gerät, Browser, ungefährer Standort (Land/Region).',
        storage: 'Cookies „_ga“ und „_ga_C0K3GX9NRV“ (je 2 Jahre), Server-Cookies „FPID“ (2 Jahre) und „FPLC“ (20 Stunden)',
        legal: '§ 25 Abs. 1 TDDDG und Art. 6 Abs. 1 lit. a DSGVO (Einwilligung)',
        transfer:
          'Die Daten laufen zuerst über den eigenen Tagging-Server des Betreibers (data.garside.digital) und werden dann an Google übermittelt. Eine Übermittlung in die USA ist möglich; Google LLC ist unter dem EU-US Data Privacy Framework zertifiziert (Art. 45 DSGVO).',
        privacy: 'https://policies.google.com/privacy?hl=de',
      },
      {
        name: 'Google Tag Manager',
        provider: google,
        purpose:
          'Steuert, welche Messungen ausgeführt werden. Wird vom eigenen Server des Betreibers (data.garside.digital) geladen, setzt selbst keine Cookies und startet Google Analytics erst nach Einwilligung.',
        data: 'Technische Verbindungsdaten zum eigenen Server; keine Übermittlung an Google ohne Einwilligung.',
        storage: 'Keine Cookies',
        legal: '§ 25 Abs. 1 TDDDG und Art. 6 Abs. 1 lit. a DSGVO (Einwilligung, für die ausgelösten Messungen)',
        transfer: 'Siehe Google Analytics 4.',
        privacy: 'https://policies.google.com/privacy?hl=de',
      },
    ],
  },
];

// English (Canada) texts of the same categories and services: same ids, same settings, only the wording differs
// (frame: PIPEDA and Quebec's Law 25, which also require opt-in for analytics). Draft, pending Ole's legal review.
// A change of services still bumps `consentVersion` above; keep both lists in step.
const googleEn = 'Google LLC, 1600 Amphitheatre Parkway, Mountain View, CA 94043, USA (in the EU: Google Ireland Limited)';
const cloudflareEn = 'Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, USA';
const usTransfer = 'Data may be stored and processed in the United States, where it may be accessible to authorities under US law.';

export const categoriesEn: Category[] = [
  {
    id: 'necessary',
    label: 'Necessary',
    required: true,
    description: 'Technically required to run and secure this website. These services cannot be switched off.',
    services: [
      {
        name: 'Consent storage',
        provider: 'Ole Garside (operator of this website)',
        purpose: 'Remembers your choice in the consent banner, so it does not appear on every page.',
        data: 'Banner version, date of your choice, selected categories. No user ID.',
        storage: 'localStorage “gd_consent”, 12 months or until the services change',
        legal: 'Necessary for the website to work and to document your consent',
        transfer: 'None. The data stays in your browser.',
      },
      {
        name: 'Cloudflare (hosting and delivery)',
        provider: cloudflareEn,
        purpose: 'Delivers the website and protects it against attacks and overload.',
        data: 'IP address, time, page requested, browser information (server log files).',
        storage: 'No cookies set by this website. Log data according to Cloudflare’s retention periods.',
        legal: 'Necessary to provide a secure, fast website',
        transfer: usTransfer,
        privacy: 'https://www.cloudflare.com/privacypolicy/',
      },
      {
        name: 'Cloudflare Turnstile (contact form spam protection)',
        provider: cloudflareEn,
        purpose: 'Tells humans from bots, so the contact form does not receive spam. Only loads once you start using the form.',
        data: 'IP address, browser and device properties, interaction signals.',
        storage: 'No cookies for analytics or advertising.',
        legal: 'Necessary to protect the contact form you are using',
        transfer: usTransfer,
        privacy: 'https://www.cloudflare.com/turnstile-privacy-policy/',
      },
    ],
  },
  {
    id: 'statistics',
    label: 'Statistics',
    description:
      'Helps me understand how the website is used (for example pages viewed, button clicks, inquiries sent), so I can improve content and services.',
    services: [
      {
        name: 'Google Analytics 4',
        provider: googleEn,
        purpose: 'Measures and analyzes website use (page views, scroll depth, clicks, form interactions). No advertising, no personalization.',
        data: 'Pseudonymous identifier, truncated or unstored IP address, pages viewed, interactions, device, browser, approximate location (country/region).',
        storage: 'Cookies “_ga” and “_ga_C0K3GX9NRV” (2 years each), server cookies “FPID” (2 years) and “FPLC” (20 hours)',
        legal: 'Your express consent (opt-in), which you can withdraw at any time',
        transfer:
          'Data first passes through the operator’s own tagging server (data.garside.digital) and is then sent to Google. ' + usTransfer,
        privacy: 'https://policies.google.com/privacy?hl=en-CA',
      },
      {
        name: 'Google Tag Manager',
        provider: googleEn,
        purpose:
          'Controls which measurements run. Loaded from the operator’s own server (data.garside.digital), sets no cookies itself and only starts Google Analytics after you consent.',
        data: 'Technical connection data to the operator’s own server; nothing is sent to Google without consent.',
        storage: 'No cookies',
        legal: 'Your express consent, for the measurements it triggers',
        transfer: 'See Google Analytics 4.',
        privacy: 'https://policies.google.com/privacy?hl=en-CA',
      },
    ],
  },
];
