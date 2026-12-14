// Last content change of a page = date of the last Git commit that touched the page's own content file
// (not the build time: a build date on every URL tells search engines nothing). Used for <lastmod> in the
// sitemap, dateModified in the JSON-LD and the visible "Stand" line on the service pages.
import { execSync } from 'node:child_process';

const git = (cmd) => {
  try { return execSync(`git ${cmd}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 60_000 }).trim(); } catch { return ''; }
};

// Cloudflare Workers Builds clones shallow: there every file's "last commit" would simply be the newest one.
// Fetch the full history once per build; if that fails, dates are left out rather than guessed.
let history;
const fullHistory = () => {
  if (history !== undefined) return history;
  if (git('rev-parse --is-shallow-repository') === 'true') git('fetch --unshallow --quiet');
  history = git('rev-parse --is-shallow-repository') === 'false';
  return history;
};

/** Source file that holds the content of a page, by its URL path. */
export const contentFile = (pathname) => {
  const p = pathname.replace(/^\/|\/$/g, '');
  if (!p) return 'src/pages/index.astro';
  if (['kontakt', 'impressum', 'datenschutz', 'ueber-mich'].includes(p)) return `src/pages/${p}.astro`;
  if (p === 'en-ca') return 'src/pages/en-ca/index.astro';
  if (['en-ca/contact', 'en-ca/privacy', 'en-ca/legal-notice', 'en-ca/about'].includes(p)) return `src/pages/${p}.astro`;
  return `src/data/pages/${p.replace(/\//g, '__')}.json`;
};

const cache = new Map();
/** ISO date of the last commit that changed the page's content, or undefined (no Git history). */
export const lastmod = (pathname) => {
  if (!fullHistory()) return undefined;
  const file = contentFile(pathname);
  if (!cache.has(file)) cache.set(file, git(`log -1 --format=%cI -- ${file}`) || undefined);
  return cache.get(file);
};
