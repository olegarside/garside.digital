import type { APIRoute } from 'astro';
import schemaData from '../data/schema.json';
import { site } from '../data/site';
import { enPrefix } from '../i18n';

// /llms.txt (llmstxt.org): a short, plain-text map of the site for AI assistants and answer engines.
// Built from the same structured data as the JSON-LD (src/data/schema.json), so both always say the same thing.
type Node = Record<string, any>;
const graph = (g: any): Node[] => (Array.isArray(g) ? g : [g]).flatMap((x) => x['@graph'] ?? [x]);

const global = graph(schemaData.global);
const org = global.find((n) => n['@type'] === 'Organization') ?? {};
const person = global.find((n) => n['@type'] === 'Person') ?? {};

const price = (o: Node) => {
  const p = o.priceSpecification ?? {};
  const amount = p.price ?? p.minPrice;
  if (amount == null) return '';
  const en = p.priceCurrency === 'CAD';
  const unit = p.unitText ? ` ${en ? 'per' : 'pro'} ${p.unitText}` : '';
  const from = p.minPrice != null && p.price == null ? (en ? 'from ' : 'ab ') : '';
  return `${from}${amount} ${p.priceCurrency ?? 'EUR'}${unit}${en ? ' plus GST/PST' : ''}`;
};

const allServices = Object.values(schemaData.pages as Record<string, any[]>)
  .flatMap((arr) => arr.flatMap(graph))
  .filter((n) => n['@type'] === 'Service' && n.url)
  .sort((a, b) => a.url.localeCompare(b.url));
// German services (DACH) and the separate English pages for clients in Canada (/en-ca/, see src/i18n.ts).
const isEn = (s: Node) => new URL(s.url).pathname.startsWith(enPrefix);
const services = allServices.filter((s) => !isEn(s));
const servicesEn = allServices.filter(isEn);

const lines = (s: Node) => {
  const offers = (Array.isArray(s.offers) ? s.offers : s.offers ? [s.offers] : [])
    .map((o: Node) => [o.name, price(o)].filter(Boolean).join(': '))
    .filter(Boolean);
  const label = isEn(s) ? 'Rates' : 'Preise';
  return `- [${s.name}](${s.url}): ${s.description ?? ''}${offers.length ? ` ${label}: ${offers.join('; ')}.` : ''}`;
};

export const GET: APIRoute = () => {
  const body = [
    `# ${site.name}`,
    '',
    `> ${org.description ?? ''}`,
    '',
    `${person.name}: ${person.jobTitle ?? ''}. Arbeitet remote für Kunden in Deutschland, Österreich und der Schweiz, auf Deutsch und Englisch.`,
    person.knowsAbout ? `Schwerpunkte: ${person.knowsAbout.join(', ')}.` : '',
    '',
    'Jede Seite gibt es auch als Markdown: an die URL `index.md` anhängen oder mit dem Header `Accept: text/markdown` abrufen.',
    '',
    '## Leistungen',
    '',
    ...services.map(lines),
    '',
    '## Kontakt',
    '',
    `- [Über mich](https://garside.digital/ueber-mich/): wer hinter Garside.digital steht und wie ich arbeite. Lebenslauf: ${site.cv}`,
    `- [Kontakt und kostenlose Erstanalyse](https://garside.digital/kontakt/): Anfrage per Formular.`,
    `- E-Mail: ${site.email}`,
    `- [LinkedIn](${site.linkedin})`,
    `- [Code dieser Website auf GitHub](${site.github})`,
    '',
    '## English (Canada)',
    '',
    'Separate English pages for businesses and agencies in Canada, with prices in CAD.',
    '',
    ...servicesEn.map(lines),
    '- [About me (English)](https://garside.digital/en-ca/about/)',
    '- [Contact (English)](https://garside.digital/en-ca/contact/)',
    '',
    '## Optional',
    '',
    '- [Impressum](https://garside.digital/impressum/)',
    '- [Datenschutz](https://garside.digital/datenschutz/)',
    '',
  ]
    .filter((l, i, a) => !(l === '' && a[i - 1] === ''))
    .join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
