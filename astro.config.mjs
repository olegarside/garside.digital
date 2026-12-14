import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { lastmod } from './src/lib/lastmod.mjs';
import { hreflang } from './src/i18n.ts';

// Canonical production domain. Staging (staging.garside.digital) serves the same build with noindex.
export default defineConfig({
  site: 'https://garside.digital',
  // Same URLs as the former WordPress site (trailing slash), so the move keeps all rankings.
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  integrations: [sitemap({
    // Error page and legal pages (noindex, see noindexPage in Base.astro) stay out of the sitemap.
    filter: (page) => !/\/(404|danke|impressum|datenschutz|privacy|legal-notice)\/?$/.test(page),
    // Pages that exist in German and English (Canada) list each other, like the hreflang links in the <head>.
    serialize: (item) => {
      const path = new URL(item.url).pathname;
      const links = hreflang(path).map((a) => ({ lang: a.lang, url: new URL(a.path, 'https://garside.digital').href }));
      return { ...item, lastmod: lastmod(path), ...(links.length ? { links } : {}) };
    },
  })],
  image: { responsiveStyles: false },
});
