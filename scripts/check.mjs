// Guardrails that run after every build (npm run build). If one fails, the build fails and Cloudflare does not deploy.
// They catch the SEO mistakes an edit can make without anyone noticing: a page that disappears or moves, a broken
// internal link, a wrong canonical, a missing title or description, broken JSON-LD, one-sided hreflang, a sitemap
// that no longer matches the pages, or an old WordPress redirect that now ends in a 404.
//
// The list of pages lives in scripts/pages.txt. Adding, moving or removing a page is meant to be a deliberate step:
// run `npm run check:update` after the build and commit the new list together with the change.
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const SITE = 'https://garside.digital';
const dist = join(process.cwd(), 'dist');
const snapshotFile = join(process.cwd(), 'scripts', 'pages.txt');
const update = process.argv.includes('--update');
const noindexBuild = String(process.env.PUBLIC_NOINDEX ?? 'true').trim() !== 'false';
// Fragments that scripts handle (cookie settings open the consent dialog), not elements with that id.
const scriptFragments = new Set(['cookie-einstellungen', 'cookie-settings']);

const errors = new Set();
const fail = (page, msg) => errors.add(`${page}: ${msg}`);

// --- Collect the built pages ---------------------------------------------------------------------------------
const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const p = join(dir, name);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const pages = new Map(); // route -> html
for (const file of walk(dist)) {
  if (!file.endsWith('/index.html')) continue;
  const route = file.slice(dist.length, -'index.html'.length);
  pages.set(route, readFileSync(file, 'utf8'));
}

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`, 'i'));
  return m ? decode(m[1]) : undefined;
};
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, 'gi')) ?? [];
const metaName = (html, name) => tags(html, 'meta').filter((t) => attr(t, 'name') === name).map((t) => attr(t, 'content'));
const linkRel = (html, rel) => tags(html, 'link').filter((t) => attr(t, 'rel') === rel);

// --- 1. Page list against the snapshot -----------------------------------------------------------------------
// Legal pages carry the marker "noindex": robots "noindex, follow" and no sitemap entry.
const noindexPage = (html) => metaName(html, 'robots')[0] === 'noindex, follow';
if (update) {
  if (noindexBuild) {
    console.error('check: run the update with PUBLIC_NOINDEX=false, otherwise the noindex markers cannot be read.');
    process.exit(1);
  }
  const lines = [...pages].map(([route, html]) => (noindexPage(html) ? `${route} noindex` : route)).sort();
  writeFileSync(snapshotFile, `${lines.join('\n')}\n`);
  console.log(`check: scripts/pages.txt updated (${lines.length} pages)`);
  process.exit(0);
}
const expected = new Map(readFileSync(snapshotFile, 'utf8').split('\n').filter(Boolean)
  .map((line) => line.split(/\s+/)).map(([route, flag]) => [route, flag === 'noindex']));
for (const route of expected.keys()) if (!pages.has(route)) fail(route, 'page is missing from the build (listed in scripts/pages.txt)');
for (const route of pages.keys()) if (!expected.has(route)) fail(route, 'new page, not listed in scripts/pages.txt (run npm run check:update if intended)');

// --- Redirects (needed to judge links) -----------------------------------------------------------------------
const redirects = new Map();
for (const line of readFileSync(join(dist, '_redirects'), 'utf8').split('\n')) {
  const [from, to, code] = line.trim().split(/\s+/);
  if (!from || from.startsWith('#')) continue;
  redirects.set(from, { to, code });
}
const isRedirect = (path) => redirects.has(path)
  || [...redirects.keys()].some((k) => k.endsWith('*') && path.startsWith(k.slice(0, -1)));

// Does an internal path resolve to something the site serves? Returns 'page', 'file', 'redirect', 'api' or null.
const resolve = (path) => {
  if (path.startsWith('/api/')) return 'api';
  if (pages.has(path)) return 'page';
  if (!path.endsWith('/') && existsSync(join(dist, path)) && statSync(join(dist, path)).isFile()) return 'file';
  if (isRedirect(path)) return 'redirect';
  return null;
};
const internal = (url) => {
  if (url.startsWith('//')) return null;
  if (url.startsWith('/')) return url;
  if (url.startsWith(`${SITE}/`) || url === SITE) return url.slice(SITE.length) || '/';
  return null;
};
const ids = (html) => new Set([...html.matchAll(/\s(?:id|name)="([^"]+)"/g)].map((m) => m[1]));

// --- Sitemap --------------------------------------------------------------------------------------------------
const sitemap = new Set([...readFileSync(join(dist, 'sitemap-0.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map((m) => m[1].slice(SITE.length)));
for (const route of sitemap) if (!pages.has(route)) fail(route, 'listed in the sitemap but not built');

const titles = new Map();
const descriptions = new Map();

for (const [route, html] of pages) {
  const legal = expected.get(route) ?? false;

  // --- 2. Head: title, description, canonical, robots, h1 ---
  const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '').trim();
  if (!title) fail(route, 'missing <title>');
  else titles.set(title, [...(titles.get(title) ?? []), route]);
  const desc = (metaName(html, 'description')[0] ?? '').trim();
  if (!desc) fail(route, 'missing meta description');
  else descriptions.set(desc, [...(descriptions.get(desc) ?? []), route]);

  const canonicals = linkRel(html, 'canonical').map((t) => attr(t, 'href'));
  if (canonicals.length !== 1) fail(route, `expected one canonical, found ${canonicals.length}`);
  else if (canonicals[0] !== SITE + route) fail(route, `canonical points to ${canonicals[0]}`);
  const ogUrl = tags(html, 'meta').filter((t) => attr(t, 'property') === 'og:url').map((t) => attr(t, 'content'))[0];
  if (ogUrl && ogUrl !== SITE + route) fail(route, `og:url points to ${ogUrl}`);

  const robots = metaName(html, 'robots');
  const wantRobots = noindexBuild ? /^noindex, nofollow$/ : legal ? /^noindex, follow$/ : /^index, follow/;
  if (robots.length !== 1 || !wantRobots.test(robots[0])) fail(route, `robots is "${robots.join(' | ')}", expected ${wantRobots}`);
  if (legal === sitemap.has(route)) fail(route, legal ? 'noindex page is in the sitemap' : 'page is missing from the sitemap');

  const h1 = (html.match(/<h1\b/g) ?? []).length;
  if (h1 !== 1) fail(route, `expected one <h1>, found ${h1}`);

  if (!existsSync(join(dist, route, 'index.md'))) fail(route, 'no Markdown version (index.md)');

  // --- 3. hreflang: targets exist and link back ---
  const alternates = linkRel(html, 'alternate').filter((t) => attr(t, 'hreflang'))
    .map((t) => ({ lang: attr(t, 'hreflang'), href: attr(t, 'href') }));
  if (alternates.length) {
    if (!alternates.some((a) => a.lang === 'x-default')) fail(route, 'hreflang without x-default');
    if (!alternates.some((a) => a.href === SITE + route)) fail(route, 'hreflang does not list the page itself');
    for (const a of alternates) {
      const target = internal(a.href);
      if (!target || !pages.has(target)) { fail(route, `hreflang ${a.lang} points to missing page ${a.href}`); continue; }
      const back = linkRel(pages.get(target), 'alternate').some((t) => attr(t, 'hreflang') && attr(t, 'href') === SITE + route);
      if (!back) fail(route, `hreflang ${a.lang} → ${target} does not link back`);
    }
  }

  // --- 4. Internal links, images and fragments ---
  const urls = [];
  for (const m of html.matchAll(/\s(href|src|poster)="([^"]*)"/g)) urls.push({ kind: m[1], url: decode(m[2]) });
  for (const m of html.matchAll(/\ssrcset="([^"]*)"/g)) {
    for (const part of decode(m[1]).split(',')) urls.push({ kind: 'srcset', url: part.trim().split(/\s+/)[0] });
  }
  for (const t of tags(html, 'meta').filter((t) => /^(og:image|twitter:image)$/.test(attr(t, 'property') ?? attr(t, 'name') ?? ''))) {
    urls.push({ kind: 'meta', url: attr(t, 'content') });
  }
  for (const { kind, url } of urls) {
    if (!url) continue;
    if (url.startsWith('#')) {
      const frag = url.slice(1);
      if (frag && !scriptFragments.has(frag) && !ids(html).has(frag)) fail(route, `link to missing anchor ${url}`);
      continue;
    }
    const path = internal(url);
    if (!path) continue;
    const [noHash, frag] = path.split('#');
    const clean = noHash.split('?')[0];
    const found = resolve(clean);
    if (!found) fail(route, `${kind} points to ${url}, which does not exist`);
    else if (found === 'redirect') fail(route, `${kind} points to ${url}, which only redirects (link the target directly)`);
    else if (found === 'page' && frag && !scriptFragments.has(frag) && !ids(pages.get(clean)).has(frag)) {
      fail(route, `link to missing anchor ${url}`);
    }
  }

  // --- 5. JSON-LD: valid JSON, and every URL of this site in it resolves ---
  for (const m of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    let data;
    try { data = JSON.parse(m[1]); } catch (e) { fail(route, `invalid JSON-LD: ${e.message}`); continue; }
    const visit = (v) => {
      if (typeof v === 'string') {
        const path = internal(v);
        if (path && v.startsWith(SITE)) {
          const clean = path.split('#')[0].split('?')[0];
          const found = resolve(clean);
          if (!found || found === 'redirect') fail(route, `JSON-LD refers to ${v}, which ${found ? 'only redirects' : 'does not exist'}`);
        }
      } else if (Array.isArray(v)) v.forEach(visit);
      else if (v && typeof v === 'object') Object.values(v).forEach(visit);
    };
    visit(data);
  }
}

for (const [title, routes] of titles) if (routes.length > 1) fail(routes.join(', '), `share the same title "${title}"`);
for (const [, routes] of descriptions) if (routes.length > 1) fail(routes.join(', '), 'share the same meta description');

// --- 6. Old WordPress redirects end on a live page or file, in one hop ---
for (const [from, { to, code }] of redirects) {
  if (code !== '301') fail(`_redirects ${from}`, `status ${code}, expected 301`);
  const found = resolve(to);
  if (!found) fail(`_redirects ${from}`, `target ${to} does not exist`);
  else if (found === 'redirect') fail(`_redirects ${from}`, `target ${to} redirects again (chain)`);
  if (!from.endsWith('*') && pages.has(from)) fail(`_redirects ${from}`, 'redirects a page that still exists');
}

if (errors.size) {
  console.error(`check: ${errors.size} problem(s) found, build stopped:\n${[...errors].map((e) => `  - ${e}`).join('\n')}`);
  process.exit(1);
}
console.log(`check: ${pages.size} pages, links, canonicals, hreflang, sitemap, JSON-LD and redirects ok`);
