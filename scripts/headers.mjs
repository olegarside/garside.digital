// Writes dist/_headers after the build. On staging (PUBLIC_NOINDEX not "false") every response also gets
// "X-Robots-Tag: noindex, nofollow", so nothing from staging.garside.digital can end up in Google.
import { writeFileSync } from 'node:fs';

const noindex = String(process.env.PUBLIC_NOINDEX ?? 'true').trim() !== 'false';
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://web.cmp.usercentrics.eu https://*.usercentrics.eu https://data.garside.digital https://www.googletagmanager.com https://challenges.cloudflare.com https://static.cloudflareinsights.com",
  "connect-src 'self' https://*.usercentrics.eu https://data.garside.digital https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://challenges.cloudflare.com https://cloudflareinsights.com",
  "img-src 'self' data: https://*.usercentrics.eu https://data.garside.digital https://*.google-analytics.com https://*.googletagmanager.com https://*.google.com",
  "style-src 'self' 'unsafe-inline' https://*.usercentrics.eu",
  "font-src 'self' data: https://*.usercentrics.eu",
  "frame-src https://challenges.cloudflare.com https://www.googletagmanager.com https://data.garside.digital",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const lines = [
  '/*',
  '  X-Content-Type-Options: nosniff',
  '  Referrer-Policy: strict-origin-when-cross-origin',
  '  Permissions-Policy: camera=(), microphone=(), geolocation=()',
  '  X-Frame-Options: DENY',
  '  Strict-Transport-Security: max-age=31536000; includeSubDomains',
  // Report-Only first: check the browser console on staging, then switch to enforcing.
  `  Content-Security-Policy-Report-Only: ${csp}`,
  ...(noindex ? ['  X-Robots-Tag: noindex, nofollow'] : []),
  '',
  '/_astro/*',
  '  Cache-Control: public, max-age=31536000, immutable',
  '',
  '/img/*',
  '  Cache-Control: public, max-age=2592000, stale-while-revalidate=86400',
  '',
  '/lottie/*',
  '  Cache-Control: public, max-age=2592000, stale-while-revalidate=86400',
  '',
];
writeFileSync('dist/_headers', lines.join('\n'));
console.log(`_headers written (noindex: ${noindex})`);
