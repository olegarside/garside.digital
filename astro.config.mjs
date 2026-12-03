import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Canonical production domain. Staging (staging.garside.digital) serves the same build with noindex.
export default defineConfig({
  site: 'https://garside.digital',
  // Same URLs as the former WordPress site (trailing slash), so the move keeps all rankings.
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  integrations: [sitemap({ filter: (page) => !/\/(404|danke)\/?$/.test(page), lastmod: new Date() })],
  image: { responsiveStyles: false },
});
