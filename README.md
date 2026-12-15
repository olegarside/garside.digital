# garside.digital

Website of **Garside.digital** – Ole Garside, freelance consultant for Web Analytics, Tracking and SEO.

This repository is the static rebuild of the former WordPress/Elementor site, live since December 2026. The URLs
stayed the same, so the move kept the rankings; content, design and tracking have been reworked since. No CMS, no
plugins, no database. Built with [Astro](https://astro.build), served by a Cloudflare Worker with static assets.
German pages for clients in Germany, Austria and Switzerland, plus a smaller English site for Canada under `/en-ca/`.

| | WordPress (Dec 2026) | This build |
|---|---|---|
| Lighthouse mobile, performance (home / SEO page) | 73–82 / 59–73 | 98 / 95 |
| CSS files per page | 33–37 | 0 (inlined, ~15 KB) |
| JavaScript before first paint | jQuery + Elementor (render-blocking) | none |
| Hosting | Managed WordPress + Cloudflare cache | Cloudflare Workers (static assets) |
| Plugins to maintain | 10+ | 0 |

_Measured with Lighthouse 12 (mobile emulation), tracking enabled; last check against the live site in December 2026._

## How this site is maintained: an LLM as the CMS

There is no admin panel. The hypothesis behind this repo: for a small business website, an LLM can replace the
editing layer of a CMS, while Git, pull requests and a static build keep everything reviewable and fast.

1. **Ask in plain language.** Ole describes a change in a chat with Claude (Anthropic), e.g. "swap the Ryte badge for
   my new DataCamp certificate on the analytics pages" or "the CTA should jump to the contact form".
2. **Claude edits the repo.** It changes the content files (`src/data/pages/*.json`, `src/pages/`), components or
   styles, runs the build and checks the result in a headless browser (desktop, phone, light and dark mode).
3. **Pull request.** Every change arrives as a PR with a short description and, for visual changes, screenshots.
   Cloudflare builds a preview of the branch. The build itself runs SEO guardrails (see below) and fails if an
   edit broke something.
4. **Review and merge.** Ole reads the diff and merges. A merge to `main` deploys to production within about a minute.

The rules Claude works by (tone of voice, design tokens, tracking and consent constraints, what not to touch) are in
[`CLAUDE.md`](CLAUDE.md). The [pull request history](https://github.com/olegarside/garside.digital/pulls?q=is%3Apr)
shows every change from the WordPress migration (December 2026) onwards, including what was asked and what was
checked.

**Guardrails.** An AI edit must not quietly change a URL, a canonical or a schema block. Three things prevent that:
structure and content are separated (canonicals, hreflang, JSON-LD and the sitemap are generated centrally, a copy
change in a JSON file cannot touch them); every change is a reviewed PR; and `scripts/check.mjs` runs at the end of
every build. It fails the build, so nothing deploys, if a page appears or disappears without `scripts/pages.txt`
being updated, an internal link, image or anchor points nowhere (or to a redirect), a canonical, `og:url`, title,
description, robots rule or `h1` is wrong or missing, hreflang pairs don't link back, the sitemap doesn't match the
pages, JSON-LD is invalid or refers to a missing page, or an old WordPress redirect ends in a 404 or a chain.

What works well: content and design changes that used to mean clicking through Elementor take one sentence; things
that were "too much effort" before (own consent manager, server-side tagging, CSP, Markdown for agents) actually got
done. What it is not: autopilot. Every change is reviewed by a human, and the setup assumes someone who can read a
diff. For a marketing team without Git, a classic CMS is still the safer choice.

## How it works

```
src/
  data/pages/*.json   content of the service pages: 9 German (SEO, Web Analytics, Seminare + sub pages) and
                      3 English ones (file name = URL path, "/" written as "__", e.g. en-ca__seo-audits.json)
  data/schema.json    Schema.org JSON-LD (Organization + Person on every page, Service/WebPage per page)
  data/consent.ts     consent categories, services and texts (banner, settings dialog, list on /datenschutz/)
  data/legal.json     Impressum and Datenschutzerklärung (HTML)
  data/shared.json    industries carousel and client testimonials
  data/site.ts        navigation, contact data, tracking IDs, noindex switch
  i18n.ts             German/English page pairs (hreflang), UI strings
  layouts/            Base (head, consent, GTM, OpenGraph) and the shared ServicePage template
  components/         one component per section type (hero, cards, accordion, FAQ, pricing, contact form, …)
  pages/              home, ueber-mich, kontakt, impressum, datenschutz, 404, the [...slug] route for service
                      pages, en-ca/ (English home, about, contact, privacy, legal notice), llms.txt and robots.txt
  lib/                image helpers, lastmod.mjs (page dates from Git)
  scripts/            consent, typing headline, scroll-reveal fallback, carousels, contact form
worker/index.ts       Cloudflare Worker: POST /api/kontakt, Markdown for agents, 301 to the trailing-slash URL
scripts/headers.mjs   writes dist/_headers (security headers incl. enforced CSP, caching, X-Robots-Tag on noindex builds)
scripts/markdown.mjs  writes a Markdown copy of every page (dist/**/index.md) after the build
scripts/check.mjs     SEO guardrails after the build (links, canonicals, hreflang, sitemap, JSON-LD, redirects)
scripts/pages.txt     the expected list of pages; update with `npm run check:update` when a page is added or moved
scripts/og-image.mjs  renders the OpenGraph preview images (public/img/og/)
design/lottie/        Lottie sources of the animations (converted to SVG, see below)
public/_redirects     old WordPress URLs (feeds, wp-login, old pages, upload files used in structured data and mails)
```

- **Content** was first migrated 1:1 from the rendered WordPress pages and has been revised since. The URLs (with
  trailing slash) are identical to the old site, which allowed the move without losing rankings.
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
  `gtag('consent','update', …)` and pushes `{event: 'consent_update', consent_analytics, consent_version}`.
- **Storage**: only `{v, ts, statistics}` in localStorage `gd_consent`, no user ID, nothing sent to a server.
- **Withdrawal**: footer link `#cookie-einstellungen` (also works as a deep link) opens the settings. Withdrawing
  deletes the `_ga*` cookies and reloads the page.
- **Google Tag Manager** `GTM-KLC8S7HH`, loaded first-party from the server-side tagging endpoint
  `https://data.garside.digital` (self-hosted sGTM), with no fallback to Google's CDN. GTM served first-party asks
  `www.googletagmanager.com/gtm.js?…&gtg_health=1` on every page, before any consent; the enforced CSP
  (`scripts/headers.mjs`) leaves that host out of `script-src` (except `/debug/` for preview mode) and blocks it.
  GTM runs in Basic Consent Mode: all Google tags require `analytics_storage`.
- The class names GTM listens to are kept on purpose: `.elementor-button` (CTA clicks), `form.elementor-form` with
  `name="Kontakt"` (form_view, form_start) and `.elementor-message-success` after a successful submit (generate_lead).

- **Cloudflare Web Analytics** (RUM) is switched on in the Cloudflare zone with "excluding visitor data in the EU"
  (EEA, UK and Switzerland). Cloudflare injects its beacon only for visitors outside those countries; it sets no
  cookies, so it needs no consent there. It is described in the privacy policy (DE and EN), not in the banner.

`PUBLIC_GTM_ID=off` builds the site without GTM and without the consent banner.

## Contact form

`POST /api/kontakt` in `worker/index.ts`: validation → honeypot → **Cloudflare Turnstile** → e-mail to Ole.
Turnstile is loaded only when someone starts using the form. Mail goes out through whichever backend is set up:

1. Cloudflare Email Service / Email Routing: a `send_email` binding named `EMAIL` in `wrangler.jsonc`, or
2. [Resend](https://resend.com): secret `RESEND_API_KEY`.

Secrets are never stored in this repository: `npx wrangler secret put TURNSTILE_SECRET` (and `RESEND_API_KEY`).

## Indexing switch

`PUBLIC_NOINDEX` (default `true`, so a forgotten variable never gets a test build indexed) controls indexing.
Production is built with `PUBLIC_NOINDEX=false`.

- `true` (test builds): `<meta name="robots" content="noindex, nofollow">`, `X-Robots-Tag: noindex, nofollow` on
  every response and `robots.txt` with `Disallow: /`.
- `false` (production): indexable, `robots.txt` allows crawling (with Cloudflare's `Content-Signal` line) and links
  the sitemap.

SEO and GEO (answer engines) come from one source, `src/data/schema.json`:
- JSON-LD on every page (Organization, Person, WebSite globally; Service, WebPage, BreadcrumbList per page).
- `/llms.txt` (`src/pages/llms.txt.ts`) lists the services with descriptions and prices from the same Service nodes.
- **Markdown for agents**: every page also exists as Markdown (`scripts/markdown.mjs`, built from the finished HTML).
  The Worker returns it for `Accept: text/markdown` on the normal URL; `/<path>/index.md` works too. The `.md`
  copies are `noindex`, the HTML stays the page that ranks.
- "Passende Leistungen" (`src/components/Related.astro`) links each service page to its parent, siblings or sub pages.
- FAQ blocks (`faq` field in a page's JSON) render as an accordion plus `FAQPage` JSON-LD.
- Sitemap `<lastmod>`, JSON-LD `dateModified` and the visible "Stand" line come from the last Git commit of the
  page's content file (`src/lib/lastmod.mjs`), not the build time. Cloudflare clones shallow, so the build fetches
  the full history first; if that fails, the dates are left out rather than guessed.
- German and English pages that belong together link each other via `hreflang` (head and sitemap), see `src/i18n.ts`.
- Typing headlines keep their reserved width in CSS (`data-text`), so the H1 text stays clean.

Canonical URLs always point to `https://garside.digital/`. Impressum, Datenschutz and their English versions are
`noindex, follow` (prop `noindexPage` in `Base.astro`) and left out of the sitemap.

## Local development

```bash
npm install
npm run dev        # http://localhost:4321 (Astro only)
npm run preview    # build + wrangler dev: static files, headers, redirects and the form endpoint
npm run check      # run the SEO guardrails again on an existing dist/
PUBLIC_NOINDEX=false npm run build && npm run check:update   # after adding, moving or removing a page
```

## Deployment (Cloudflare Workers Builds)

1. Cloudflare dashboard → Workers & Pages → Create → Import a repository → `olegarside/garside.digital`.
2. Project name `garside-digital` (must match `name` in `wrangler.jsonc`).
3. Build command `npm run build`, deploy command `npx wrangler deploy`.
4. Build variables: `NODE_VERSION=22`, `PUBLIC_NOINDEX=false` for production.
5. Worker → Settings → Domains & Routes → `garside.digital` as Custom Domain; `www` redirects to the apex.
6. Secrets (type "Secret", runtime, not build variables): `TURNSTILE_SECRET` and `RESEND_API_KEY`.

Every push to `main` deploys to production. Pull requests get a Worker Preview URL; previews inherit no
secrets, so the contact form there answers `502 not_configured` (see the `previews` block in `wrangler.jsonc`).

Lessons from the move (December 2026): turn off the Cloudflare Google Tag Gateway for the zone (it injects a second
GTM snippet), remove old zone rules from the WordPress days (a Transform Rule with the old CSP overrode the
Worker's headers), and submit the new sitemap in Search Console.
