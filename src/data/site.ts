// Site-wide settings. Everything here is public (it appears in every page's source), so it lives in Git.
const env = import.meta.env;

export const site = {
  name: 'Garside.digital',
  person: 'Ole Garside',
  email: 'ole@garside.digital',
  linkedin: 'https://www.linkedin.com/in/ole-garside-87650976/',
  xing: 'https://www.xing.com/profile/Ole_Garside',
  cv: 'https://olegarside.com/',
  github: 'https://github.com/olegarside/garside.digital',
};

/** true for the staging build: every page gets noindex (meta + X-Robots-Tag) and robots.txt disallows crawling. */
export const noindex = String(env.PUBLIC_NOINDEX ?? 'true').trim() !== 'false';

/** Google Tag Manager web container. Set PUBLIC_GTM_ID=off to build without GTM and the consent banner. */
export const gtmId = String(env.PUBLIC_GTM_ID ?? 'GTM-KLC8S7HH').trim();
export const trackingOn = /^GTM-[A-Z0-9]+$/.test(gtmId);

/** Tagging server (self-hosted sGTM). gtm.js is loaded only from here, see the CSP in scripts/headers.mjs. */
export const sgtmUrl = String(env.PUBLIC_SGTM_URL ?? 'https://data.garside.digital').trim().replace(/\/+$/, '');

/** Cloudflare Turnstile site key for the contact form (public by design). */
export const turnstileSitekey = String(env.PUBLIC_TURNSTILE_SITEKEY ?? '0x4AAAAAAB6S7q-FgXOf_VUn').trim();

export const nav = [
  { href: '/web-analytics-beratung/', label: 'Web Analytics Beratung' },
  { href: '/seo-beratung/', label: 'SEO Beratung' },
  { href: '/seminare/', label: 'Seminare' },
  { href: '/ueber-mich/', label: 'Über mich' },
];

export const footerServices = [
  { href: '/seo-beratung/seo-analysen/', label: 'SEO Analysen' },
  { href: '/seo-beratung/content-marketing-strategie/', label: 'Content Marketing Strategie' },
  { href: '/seo-beratung/linkbuilding/', label: 'Linkbuilding' },
  { href: '/seminare/google-analytics-schulungen/', label: 'Google Analytics Schulungen' },
  { href: '/seminare/seo-schulungen/', label: 'SEO Schulungen' },
  { href: '/web-analytics-beratung/piwik-pro-beratung/', label: 'Piwik Pro Beratung' },
];

/** English (Canada) site under /en-ca/: its own, smaller navigation (see src/i18n.ts). */
export const navEn = [
  { href: '/en-ca/web-analytics-consulting/', label: 'Web Analytics' },
  { href: '/en-ca/seo-consulting/', label: 'SEO Consulting' },
  { href: '/en-ca/seo-audits/', label: 'SEO Audits' },
  { href: '/en-ca/about/', label: 'About' },
];

export const footerServicesEn = [
  { href: '/en-ca/web-analytics-consulting/', label: 'GA4 & Google Tag Manager' },
  { href: '/en-ca/web-analytics-consulting/', label: 'Server-side tagging' },
  { href: '/en-ca/seo-consulting/', label: 'SEO consulting' },
  { href: '/en-ca/seo-audits/', label: 'SEO audits' },
];
