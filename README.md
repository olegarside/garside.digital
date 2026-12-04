# garside.digital

Website of **Garside.digital** – Ole Garside, freelance consultant for Web Analytics, Tracking and SEO.

This repository is the static rebuild of the former WordPress/Elementor site: same URLs, same content, same design,
same tracking, but without a CMS, plugins or database. Built with [Astro](https://astro.build), served by a
Cloudflare Worker with static assets.

| | WordPress (Dec 2026) | This build |
|---|---|---|
| Lighthouse mobile, performance (home / SEO page) | 73–82 / 59–73 | 98 / 95 |
| CSS files per page | 33–37 | 0 (inlined, ~15 KB) |
| JavaScript before first paint | jQuery + Elementor (render-blocking) | none |
| Hosting | Managed WordPress + Cloudflare cache | Cloudflare Workers (static assets) |
| Plugins to maintain | 10+ | 0 |

_Measured locally with Lighthouse 12 (mobile emulation), tracking enabled._

## How it works

```
src/
  data/pages/*.json   content of the 9 service pages (SEO, Web Analytics, Seminare + sub pages)
  data/schema.json    Schema.org JSON-LD (Organization + Person on every page, Service/WebPage per page)
  data/legal.json     Impressum and Datenschutzerklärung (HTML)
  data/shared.json    industries carousel and client testimonials
  data/site.ts        navigation, contact data, tracking IDs, noindex switch
  layouts/            Base (head, consent, GTM) and the shared ServicePage template
  components/         one component per section type (hero, cards, accordion, pricing, contact form, …)
  pages/              home, kontakt, impressum, datenschutz, 404 and the [...slug] route for service pages
  scripts/            typing headline, scroll-reveal fallback, carousels, contact form
worker/index.ts       Cloudflare Worker: only handles POST /api/kontakt, everything else is static
scripts/headers.mjs   writes dist/_headers (security headers, caching, X-Robots-Tag on staging)
public/_redirects     old WordPress URLs (feeds, wp-login, upload files used in structured data)
```

- **Content** was migrated from the live WordPress pages (rendered HTML), so text, headings and meta titles match
  1:1. The URLs (with trailing slash) are identical, which allows a move without losing rankings.
- **Images** from `/wp-content/uploads/` live in `src/assets/img/` with the same year/month path and are converted
  to AVIF/WebP with responsive `srcset` at build time. Decorative SVGs and the animations are served from `public/`.
- **Animations**: the old Lottie illustrations are converted once into plain SVGs with native SMIL animation
  (`public/anim/`, shown with `<img>` by `src/components/Anim.astro`). No `lottie-web`, no JSON parsing, no script
  on the main thread, and a still frame for visitors who prefer reduced motion. The Lottie sources stay in
  `design/lottie/`; after changing one, run `node scripts/lottie-to-svg.cjs design/lottie/<name>.json
  public/anim/<name>.svg --static public/anim/<name>-static.svg` (needs Playwright and the `lottie-web` dev dependency; add `--reverse` for the
  ping-pong service illustrations, `--step 2 --tol 0.8` keeps 60 fps files small, `--css <file>` embeds a
  stylesheet, e.g. `design/lottie/hero-scene.dark.css` for the dark-mode clouds; give layers a `cl` class to target them).
- **CSS**: one small inline `<style>` per page instead of 33–37 Elementor files and one ID per widget.
  `src/styles/global.css` is split into cascade layers (`reset, tokens, base, layout, components, utilities`);
  Astro's scoped component styles are unlayered and therefore always win over them.
  - **Tokens**: colours are `light-dark()` pairs (`--bg`, `--surface`, `--text`, `--line`, `--primary-text`,
    `--pink-text`, …), font sizes (`--fs-display` … `--fs-small`) and spacing (`--space-1` … `--space-8`,
    `--space-section`, `--gap`) are fluid `clamp()` values from 390 to 1440 px. Use tokens, not raw px or hex.
  - **Dark mode** follows the system setting; the header button (`ThemeToggle.astro`) stores an override in
    `localStorage.gd_theme` and sets `data-theme` plus the `is-dark` class on `<html>` before first paint.
  - **Layout**: `.auto-grid` (`--min` sets the column width) replaces most breakpoints, the contact block uses a
    container query. Remaining breakpoints: 1366, 1024, 900 and 767 px.
  - **Motion**: entrance animations are scroll-driven (`animation-timeline: view()`) with an IntersectionObserver
    fallback, page changes use View Transitions, and `prefers-reduced-motion` turns all of it off.
  - **Accessibility**: tap targets ≥ 44 px, one visible focus ring (`--focus`), text colours checked for 4.5:1 in
    both themes, hover effects only on devices that can hover.
- **Graphics in CSS instead of Elementor widgets**: line icons are SVG masks filled with a colour or gradient
  (`.mask-icon`), the floating ring/triangle/dot shapes are pure CSS (`.shape`), wave separators are one shared CSS
  mask, and the experience badge ripple is a `box-shadow` animation. No extra images or Lottie files for decoration.
- **No layout shift**: the typing headline reserves the width of its longest word; every image has dimensions.

## Tracking and consent

Own consent manager instead of Usercentrics (no third-party CMP, no external script), built along the
DSK-Orientierungshilfe Digitale Dienste (v1.2, 11/2024) and Google Consent Mode v2:

- **Config** in `src/data/consent.ts`: categories, services and texts. It feeds the banner, the settings dialog and
  the service list on `/datenschutz/`, so all three always match. Git history documents which text was shown when.
  Change a service or purpose → bump `consentVersion`, everyone is asked again. Decisions expire after 12 months.
- **Banner** (`src/components/ConsentManager.astro`): "Alle ablehnen" and "Alle akzeptieren" on the first layer with
  identical styling, nothing preselected, the page stays usable. A settings dialog lists every service.
- **Consent Mode**: an inline script in `Base.astro` sets the default (everything denied) before GTM loads and sends
  the `update` right away for returning visitors. On every decision `src/scripts/consent.ts` sends
  `gtag('consent','update', …)` and pushes `{event: 'consent_update', consent_statistics, consent_version}`.
- **Storage**: only `{v, ts, statistics}` in localStorage `gd_consent`, no user ID, nothing sent to a server.
- **Withdrawal**: footer link `#cookie-einstellungen` (also works as a deep link) opens the settings. Withdrawing
  deletes the `_ga*` cookies and reloads the page.
- **Google Tag Manager** `GTM-KLC8S7HH`, loaded first-party from the server-side tagging endpoint
  `https://data.garside.digital` (self-hosted sGTM). Google's CDN is used as fallback only after consent.
  GTM runs in Basic Consent Mode: all Google tags require `analytics_storage`.
- The class names GTM listens to are kept on purpose: `.elementor-button` (CTA clicks), `form.elementor-form` with
  `name="Kontakt"` (form_view, form_start) and `.elementor-message-success` after a successful submit (generate_lead).

`PUBLIC_GTM_ID=off` builds the site without GTM and without the consent banner.

## Contact form

`POST /api/kontakt` in `worker/index.ts`: validation → honeypot → **Cloudflare Turnstile** → e-mail to Ole.
Turnstile is loaded only when someone starts using the form. Mail goes out through whichever backend is set up:

1. Cloudflare Email Service / Email Routing: a `send_email` binding named `EMAIL` in `wrangler.jsonc`, or
2. [Resend](https://resend.com): secret `RESEND_API_KEY`.

Secrets are never stored in this repository: `npx wrangler secret put TURNSTILE_SECRET` (and `RESEND_API_KEY`).

## Staging vs. production

`PUBLIC_NOINDEX` (default `true`) controls indexing:

- `true` (staging): `<meta name="robots" content="noindex, nofollow">`, `X-Robots-Tag: noindex, nofollow` on every
  response and `robots.txt` with `Disallow: /`.
- `false` (production): indexable, `robots.txt` allows crawling and links the sitemap.

SEO and GEO (answer engines) come from one source, `src/data/schema.json`:
- JSON-LD on every page (Organization, Person, WebSite globally; Service, WebPage, BreadcrumbList per page).
- `/llms.txt` (`src/pages/llms.txt.ts`) lists the services with descriptions and prices from the same Service nodes.
- "Passende Leistungen" (`src/components/Related.astro`) links each service page to its parent, siblings or sub pages.
- Sitemap `<lastmod>` is the last Git commit of the page's content file (`astro.config.mjs`), not the build time; it is left out when the build runs on a shallow clone (Cloudflare Workers Builds default).
- Typing headlines keep their reserved width in CSS (`data-text`), so the H1 text stays clean.

Canonical URLs always point to `https://garside.digital/`.

## Local development

```bash
npm install
npm run dev        # http://localhost:4321 (Astro only)
npm run preview    # build + wrangler dev: static files, headers, redirects and the form endpoint
```

## Deployment (Cloudflare Workers Builds)

1. Cloudflare dashboard → Workers & Pages → Create → Import a repository → `olegarside/garside.digital`.
2. Project name `garside-digital` (must match `name` in `wrangler.jsonc`).
3. Build command `npm run build`, deploy command `npx wrangler deploy`.
4. Build variables: `NODE_VERSION=22`, `PUBLIC_NOINDEX=true` for staging.
5. Worker → Settings → Domains & Routes → add `staging.garside.digital` as Custom Domain.
6. Secrets: `TURNSTILE_SECRET` (and `RESEND_API_KEY` if Resend is used).

Every push to `main` deploys; other branches get preview URLs.

## Go-live checklist (later)

- Set `PUBLIC_NOINDEX=false`, add `garside.digital` + `www.garside.digital` as custom domains, redirect www → apex.
- Turn off the Cloudflare Google Tag Gateway for the zone if it would inject a second GTM snippet.
- Update the privacy policy (hosting is now Cloudflare instead of Raidboxes; Optimole and WordPress are gone).
- Search Console: submit `https://garside.digital/sitemap-index.xml`, watch coverage for a few weeks.
