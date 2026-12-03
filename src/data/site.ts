// Site-wide settings. Everything here is public (it appears in every page's source), so it lives in Git.
const env = import.meta.env;

export const site = {
  name: 'Garside.digital',
  person: 'Ole Garside',
  email: 'ole@garside.digital',
  linkedin: 'https://www.linkedin.com/in/ole-garside-87650976/',
  xing: 'https://www.xing.com/profile/Ole_Garside',
};

/** true for the staging build: every page gets noindex (meta + X-Robots-Tag) and robots.txt disallows crawling. */
export const noindex = String(env.PUBLIC_NOINDEX ?? 'true').trim() !== 'false';

/** Google Tag Manager web container. Set PUBLIC_GTM_ID=off to build without GTM and Usercentrics. */
export const gtmId = String(env.PUBLIC_GTM_ID ?? 'GTM-KLC8S7HH').trim();
export const trackingOn = /^GTM-[A-Z0-9]+$/.test(gtmId);

/** Tagging server (sGTM on the homelab). gtm.js is loaded from here; Google's CDN is the fallback. */
export const sgtmUrl = String(env.PUBLIC_SGTM_URL ?? 'https://data.garside.digital').trim().replace(/\/+$/, '');

/** Usercentrics Web CMP (v3) settings ID. */
export const usercentricsId = String(env.PUBLIC_USERCENTRICS_ID ?? 'bKJs9Lw6A5i6_R').trim();

/** Cloudflare Turnstile site key for the contact form (public by design). */
export const turnstileSitekey = String(env.PUBLIC_TURNSTILE_SITEKEY ?? '0x4AAAAAAB6S7q-FgXOf_VUn').trim();

export const nav = [
  { href: '/web-analytics-beratung/', label: 'Web Analytics Beratung' },
  { href: '/seo-beratung/', label: 'SEO Beratung' },
  { href: '/seminare/', label: 'Seminare' },
];

export const footerServices = [
  { href: '/seo-beratung/seo-analysen/', label: 'SEO Analysen' },
  { href: '/seo-beratung/content-marketing-strategie/', label: 'Content Marketing Strategie' },
  { href: '/seo-beratung/linkbuilding/', label: 'Linkbuilding' },
  { href: '/seminare/google-analytics-schulungen/', label: 'Google Analytics Schulungen' },
  { href: '/seminare/seo-schulungen/', label: 'SEO Schulungen' },
  { href: '/web-analytics-beratung/piwik-pro-beratung/', label: 'Piwik Pro Beratung' },
];
