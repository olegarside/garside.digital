// Renders the social preview images (Open Graph / Twitter, 1200×630) to public/img/og/.
// Run after changing the photo, the logo or the texts below:  node scripts/og-image.mjs
// Uses the Playwright/Chromium that is installed globally (not a project dependency, the images are committed).
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const b64 = (p) => readFileSync(root + p).toString('base64');

const photo = `data:image/jpeg;base64,${b64('src/assets/img/ole/ole-garside-raum.jpg')}`;
const logo = `data:image/svg+xml;base64,${b64('public/favicon.svg')}`;
const jost = `data:font/woff2;base64,${b64('node_modules/@fontsource-variable/jost/files/jost-latin-wght-normal.woff2')}`;
const manrope = `data:font/woff2;base64,${b64('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2')}`;

// Keep in step with og:image:alt in src/layouts/Base.astro.
const variants = {
  de: {
    eyebrow: 'Web Analytics & SEO Freelancer',
    title: 'Saubere Daten,<br>klare Entscheidungen.',
    text: 'GA4, Google Tag Manager, Server-Side Tagging und SEO: persönlich, ehrlich und verständlich.',
    url: 'garside.digital',
  },
  en: {
    eyebrow: 'Freelance web analytics & SEO',
    title: 'Clean data,<br>clear decisions.',
    text: 'GA4, Google Tag Manager, server-side tagging and SEO: hands-on, honest and easy to follow.',
    url: 'garside.digital/en-ca',
  },
};

const page = (v) => `<!doctype html><html><head><style>
@font-face { font-family: Jost; src: url(${jost}) format('woff2'); font-weight: 100 900; }
@font-face { font-family: Manrope; src: url(${manrope}) format('woff2'); font-weight: 200 800; }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; overflow: hidden; font-family: Manrope, sans-serif; color: #fff;
  background: linear-gradient(120deg, #190f4d 0%, #492978 55%, #c218fa 100%); position: relative; }
.photo { position: absolute; right: 0; top: 0; width: 470px; height: 630px; object-fit: cover; object-position: 52% 30%;
  -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 90px); mask-image: linear-gradient(90deg, transparent 0, #000 90px); }
.glow { position: absolute; left: -160px; bottom: -220px; width: 560px; height: 560px; border-radius: 50%;
  background: radial-gradient(circle, rgba(243,110,255,.45), transparent 70%); }
.copy { position: absolute; left: 72px; top: 64px; width: 660px; display: flex; flex-direction: column; height: 502px; }
.brand { display: flex; align-items: center; gap: 16px; font-family: Jost; font-weight: 600; font-size: 30px; letter-spacing: .01em; }
.brand img { width: 56px; height: 56px; background: #fff; border-radius: 14px; padding: 8px; }
.eyebrow { margin-top: auto; font-weight: 700; font-size: 22px; letter-spacing: .08em; text-transform: uppercase; color: #ff8fa6; }
h1 { margin-top: 14px; font-family: Jost; font-weight: 600; font-size: 64px; line-height: 1.05; }
p { margin-top: 22px; font-size: 25px; line-height: 1.4; color: #e8e9ff; max-width: 600px; }
.url { margin-top: auto; font-weight: 700; font-size: 22px; color: #fff; opacity: .9; }
.url::before { content: ''; display: inline-block; width: 40px; height: 4px; border-radius: 2px; background: #e3627e; vertical-align: middle; margin-right: 14px; }
</style></head><body>
<div class="glow"></div>
<img class="photo" src="${photo}" alt="">
<div class="copy">
  <div class="brand"><img src="${logo}" alt="">Ole Garside</div>
  <div class="eyebrow">${v.eyebrow}</div>
  <h1>${v.title}</h1>
  <p>${v.text}</p>
  <div class="url">${v.url}</div>
</div>
</body></html>`;

mkdirSync(root + 'public/img/og', { recursive: true });
const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const [lang, v] of Object.entries(variants)) {
  await tab.setContent(page(v), { waitUntil: 'load' });
  await tab.evaluate(() => document.fonts.ready);
  const out = `public/img/og/garside-digital-${lang}.jpg`;
  await tab.screenshot({ path: root + out, type: 'jpeg', quality: 86 });
  console.log('wrote', out);
}
await browser.close();
