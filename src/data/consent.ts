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
        storage: 'Cookies „_ga“ und „_ga_C0K3GX9NRV“ (je 2 Jahre), Server-Cookie „FPID“ (2 Jahre)',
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
