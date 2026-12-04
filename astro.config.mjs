import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { lastmod } from './src/lib/lastmod.mjs';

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
