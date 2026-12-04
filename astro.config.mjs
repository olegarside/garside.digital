import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { execSync } from 'node:child_process';

// <lastmod> = last Git commit that changed the page's own content file, not the build time (a build date on
// every URL tells search engines nothing). Without Git history (e.g. a shallow clone) lastmod is left out.
const contentFile = (pathname) => {
  const p = pathname.replace(/^\/|\/$/g, '');
  if (!p) return 'src/pages/index.astro';
  if (['kontakt', 'impressum', 'datenschutz'].includes(p)) return `src/pages/${p}.astro`;
  return `src/data/pages/${p.replace(/\//g, '__')}.json`;
};
const git = (cmd) => { try { return execSync(`git ${cmd}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
// Cloudflare builds from a shallow clone: there every file's "last commit" is simply the newest one.
const fullHistory = git('rev-parse --is-shallow-repository') === 'false';
const lastmod = (pathname) => {
  if (!fullHistory) return undefined;
  try {
    return execSync(`git log -1 --format=%cI -- ${contentFile(pathname)}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || undefined;
  } catch { return undefined; }
};

// Canonical production domain. Staging (staging.garside.digital) serves the same build with noindex.
export default defineConfig({
  site: 'https://garside.digital',
  // Same URLs as the former WordPress site (trailing slash), so the move keeps all rankings.
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  integrations: [sitemap({
    filter: (page) => !/\/(404|danke)\/?$/.test(page),
    serialize: (item) => ({ ...item, lastmod: lastmod(new URL(item.url).pathname) }),
  })],
  image: { responsiveStyles: false },
});
