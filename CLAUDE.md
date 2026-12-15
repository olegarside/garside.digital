# CLAUDE.md

Working rules for Claude (or any other coding agent) on garside.digital. This site has no CMS: content, design and
tracking are edited here in Git, by an LLM, and reviewed by Ole in a pull request. See "How this site is maintained"
in the README for the workflow.

## Workflow

- Work on a branch, never push to `main`. Every change goes into a pull request with a short German description of
  what changed and why. Ole reviews and merges; a merge to `main` deploys to production (Cloudflare Workers Builds).
- Before opening the PR: `npm run build` must pass. It ends with `scripts/check.mjs` (SEO guardrails); fix what it
  reports, never weaken a check to get green. Only when a page is added, moved or removed on purpose, update the
  list with `PUBLIC_NOINDEX=false npm run build && npm run check:update` and say so in the PR. For anything visible, run `npm run preview` and look at the page
  in a browser (desktop 1440 px, phone 390 px, light and dark mode). Screenshots in the PR or the chat help the review.
- PR previews (Cloudflare Worker Previews) have no secrets: the contact form answers `502 not_configured` there.
  That is expected, not a bug.
- Keep PRs small and focused. Say what you could not check (e.g. GTM preview mode, a real form submission).
- Never commit secrets. Everything in `src/data/site.ts`, `.env.example` and `wrangler.jsonc` is public by design.

## Where things live

- Service pages: `src/data/pages/<path>.json` (`/` in the URL path written as `__`). Other pages: `src/pages/`.
- Structured data: `src/data/schema.json` (also feeds `/llms.txt`). Consent texts and services: `src/data/consent.ts`.
- Legal texts: `src/data/legal.json` (German), `src/pages/en-ca/privacy.astro` and `legal-notice.astro` (English).
- German/English page pairs and UI strings: `src/i18n.ts`. Navigation and contact data: `src/data/site.ts`.

## Content and tone

- German pages: informal "du", gender-inclusive with colon (`Kund:innen`), personal and slightly northern German
  ("Moin"), not like a generic agency. No buzzwords.
- English pages (`/en-ca/`) are written for their own audience (Canada), not translated 1:1. Prices in CAD, "plus
  GST/PST". German service pages do not mention Canada; the about page is the only place that names locations.
- Facts must be current: e.g. no "IP anonymization" in GA4, no Universal Analytics terms. When unsure, look it up.
- Titles follow "Keyword | Ole Garside". Page URLs never change (they carry the rankings); if one must, add a 301 in
  `public/_redirects`.

## Design and CSS

- Colours only as `light-dark()` tokens from `src/styles/global.css`; font sizes `--fs-*`, spacing `--space-*`.
  No raw hex or px values for colours, sizes or spacing in components.
- Every change must work in dark mode too. Breakpoints: 1366, 1024, 900, 767 px; prefer `.auto-grid` over new ones.
- Headings: the small pink eyebrow is a `<p>` above the title, only the title is a heading (`SectionHead.astro`).
  Titles must describe the section on their own; one `h1` per page.
- Images: raster files in `src/assets/img/` (converted to AVIF/WebP by `Img.astro`), SVGs in `public/`.
  Every image has width and height.

## Tracking, consent, security

- GTM listens to `.elementor-button` (CTA clicks), `form.elementor-form` with a `name` (form events) and
  `.elementor-message-success`. Keep these class names even though Elementor is gone.
- Changing a consent service or purpose in `src/data/consent.ts` means bumping `consentVersion` (everyone is asked
  again) and keeping the German and English lists in step.
- Nothing may contact Google before consent. The CSP in `scripts/headers.mjs` is enforced: a new external host must be
  added there on purpose, never by loosening it with wildcards.
- Legal pages stay `noindex, follow` (`noindexPage` prop) and out of the sitemap.
