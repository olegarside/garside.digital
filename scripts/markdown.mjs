// Writes a Markdown version of every built page next to its HTML (dist/<path>/index.md) after the build.
// AI agents that ask for "Accept: text/markdown" get it from the Worker (worker/index.ts), the same
// thing Cloudflare's "Markdown for Agents" does on paid plans. Built from the finished HTML, so it never
// drifts from the page: only the main content, without navigation, forms, scripts, icons and the carousel.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import TurndownService from 'turndown';

const dist = new URL('../dist/', import.meta.url).pathname;
const site = 'https://garside.digital';

const td = new TurndownService({ headingStyle: 'atx', bulletListMarker: '-', codeBlockStyle: 'fenced', emDelimiter: '*' });
// Interface parts that mean nothing in plain text.
td.remove(['script', 'style', 'svg', 'noscript', 'form', 'button', 'iframe', 'template', 'picture', 'img']);
td.addRule('ariaHidden', { filter: (n) => n.getAttribute?.('aria-hidden') === 'true', replacement: () => '' });
// The contact block is a form: replace it with a plain pointer to the contact page.
let lang = 'de';
td.addRule('contact', {
  filter: (n) => n.nodeName === 'SECTION' && n.getAttribute('id') === 'kontakt',
  replacement: () => lang === 'en-CA'
    ? `\n\n## Contact\n\nSend an inquiry through the form at ${site}/en-ca/contact/ or email ole@garside.digital.\n\n`
    : `\n\n## Kontakt\n\nAnfragen über das Formular auf ${site}/kontakt/ oder per E-Mail an ole@garside.digital.\n\n`,
});
// Links: absolute URLs, so the Markdown works outside the site too. In-page anchors become plain text.
td.addRule('links', {
  filter: (n) => n.nodeName === 'A' && n.getAttribute('href'),
  replacement: (content, n) => {
    const href = n.getAttribute('href');
    const text = content.trim();
    if (!text) return '';
    if (href.startsWith('#')) return ''; // in-page buttons ("Angebot anfragen" → contact form)
    return `[${text}](${new URL(href, site).href})`;
  },
});
// Eyebrow + title share one heading on the page ("SEO Beratung vom Freelancer Optimiere deine Rankings"):
// separate them, so the heading reads as a sentence (the page already has a space after the eyebrow).
td.addRule('eyebrow', {
  filter: (n) => n.nodeName === 'SPAN' && /\beyebrow\b/.test(n.getAttribute('class') ?? ''),
  replacement: (content) => { const t = content.trim(); return t ? (/[?!.:]$/.test(t) ? t : `${t}:`) : ''; },
});
// "Passende Leistungen": name and description sit in one link.
td.addRule('relatedText', {
  filter: (n) => n.nodeName === 'SPAN' && n.previousElementSibling?.nodeName === 'STRONG',
  replacement: (content) => ` – ${content.trim()}`,
});
// FAQ accordion: the question becomes a heading, the answer follows as text.
td.addRule('summary', { filter: 'summary', replacement: (content) => `\n\n${content.trim()}\n\n` });

const meta = (html, re) => html.match(re)?.[1]?.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'") ?? '';
const yaml = (s) => JSON.stringify(s); // a JSON string is valid YAML

const pages = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  if (statSync(p).isDirectory()) return pages(p);
  return f === 'index.html' ? [p] : [];
});

let count = 0;
for (const file of pages(dist)) {
  const path = `/${relative(dist, file).replace(/index\.html$/, '')}`;
  if (path === '/404/') continue;
  const html = readFileSync(file, 'utf8');
  lang = html.match(/<html lang="([^"]+)"/)?.[1] ?? 'de';
  const main = html.match(/<main[^>]*>([\s\S]*)<\/main>/)?.[1];
  if (!main) continue;
  const title = meta(html, /<title>([^<]*)<\/title>/);
  const description = meta(html, /<meta name="description" content="([^"]*)"/);
  const modified = html.match(/"dateModified":"([^"]+)"/)?.[1];
  const body = td.turndown(main).replace(/\n{3,}/g, '\n\n').trim();
  const front = [
    '---',
    `title: ${yaml(title)}`,
    `description: ${yaml(description)}`,
    `url: ${site}${path}`,
    ...(modified ? [`last_modified: ${modified}`] : []),
    'author: Ole Garside',
    `language: ${lang}`,
    '---',
  ].join('\n');
  writeFileSync(file.replace(/index\.html$/, 'index.md'), `${front}\n\n${body}\n`);
  count++;
}
console.log(`markdown: ${count} pages written as index.md`);
