/**
 * garside.digital Worker. Static files are served by the asset binding without touching this code
 * (see "run_worker_first" in wrangler.jsonc); only POST /api/kontakt runs here.
 *
 * Contact form flow: validate → honeypot → Cloudflare Turnstile → send mail → JSON response.
 * Mail goes out through one of two backends, whichever is configured:
 *   1. Cloudflare Email Service / Email Routing: "send_email" binding named EMAIL (no API key needed).
 *   2. Resend (https://resend.com): secret RESEND_API_KEY.
 * Secrets (never in Git): TURNSTILE_SECRET, RESEND_API_KEY → `npx wrangler secret put <NAME>`.
 */
import { EmailMessage } from 'cloudflare:email';

interface Env {
  ASSETS: Fetcher;
  EMAIL?: SendEmail;
  TURNSTILE_SECRET?: string;
  RESEND_API_KEY?: string;
  CONTACT_TO: string;
  CONTACT_FROM: string;
}

const json = (body: object, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  });

const clean = (v: FormDataEntryValue | null, max: number) => String(v ?? '').replace(/\r/g, '').trim().slice(0, max);
const oneLine = (s: string) => s.replace(/[\n\t]+/g, ' ');
const emailRe = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

async function verifyTurnstile(token: string, ip: string | null, secret: string): Promise<boolean> {
  const body = new FormData();
  body.append('secret', secret);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
  const data = (await res.json()) as { success?: boolean };
  return data.success === true;
}

function mimeEncode(s: string) {
  // RFC 2047 encoded-word for non-ASCII header values (umlauts in names/subjects).
  return /^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${btoa(String.fromCharCode(...new TextEncoder().encode(s)))}?=`;
}

function addrOnly(s: string) {
  return s.match(/<([^>]+)>/)?.[1] ?? s;
}

async function sendMail(env: Env, m: { replyTo: string; replyName: string; subject: string; text: string }) {
  if (env.EMAIL) {
    const from = addrOnly(env.CONTACT_FROM);
    const to = addrOnly(env.CONTACT_TO);
    const raw = [
      `From: ${mimeEncode('Kontaktformular garside.digital')} <${from}>`,
      `To: <${to}>`,
      `Reply-To: ${mimeEncode(m.replyName)} <${m.replyTo}>`,
      `Subject: ${mimeEncode(m.subject)}`,
      `Message-ID: <${crypto.randomUUID()}@garside.digital>`,
      `Date: ${new Date().toUTCString()}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=utf-8',
      'Content-Transfer-Encoding: 8bit',
      '',
      m.text,
    ].join('\r\n');
    await env.EMAIL.send(new EmailMessage(from, to, raw));
    return;
  }
  if (env.RESEND_API_KEY) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.CONTACT_FROM, to: [env.CONTACT_TO], reply_to: `${m.replyName} <${m.replyTo}>`, subject: m.subject, text: m.text }),
    });
    if (!res.ok) throw Object.assign(new Error(`resend ${res.status}: ${await res.text()}`), { reason: `resend_${res.status}` });
    return;
  }
  throw Object.assign(new Error('no mail backend configured (EMAIL binding or RESEND_API_KEY)'), { reason: 'not_configured' });
}

async function handleContact(req: Request, env: Env): Promise<Response> {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ ok: false, error: 'invalid' }, 400);
  }
  // Honeypot: bots fill every field. Pretend success so they don't retry.
  if (clean(form.get('company'), 200)) return json({ ok: true });

  const name = oneLine(clean(form.get('name'), 200));
  const email = oneLine(clean(form.get('email'), 200));
  const website = oneLine(clean(form.get('website'), 300));
  const message = clean(form.get('message'), 5000);
  const services = form.getAll('services').map((s) => oneLine(clean(s, 100))).filter(Boolean).slice(0, 10);
  const page = oneLine(clean(form.get('page'), 200));
  const formName = oneLine(clean(form.get('form_name'), 100)) || 'Kontakt';
  if (!name || !emailRe.test(email) || !website) return json({ ok: false, error: 'validation' }, 422);

  if (env.TURNSTILE_SECRET) {
    const token = clean(form.get('cf-turnstile-response'), 4096);
    const ok = token && (await verifyTurnstile(token, req.headers.get('CF-Connecting-IP'), env.TURNSTILE_SECRET));
    if (!ok) return json({ ok: false, error: 'turnstile' }, 403);
  } else {
    console.warn('TURNSTILE_SECRET not set: contact form runs without bot protection');
  }

  const host = new URL(req.url).host;
  const text = [
    `Neue Anfrage über das Formular "${formName}" auf ${host}${page}`,
    '',
    `Name: ${name}`,
    `E-Mail: ${email}`,
    `Website: ${website}`,
    `Services: ${services.length ? services.join(', ') : '–'}`,
    '',
    'Nachricht:',
    message || '–',
  ].join('\n');

  try {
    await sendMail(env, { replyTo: email, replyName: name, subject: `Neue Anfrage von ${name} (${formName})`, text });
  } catch (e) {
    console.error('contact form mail failed', e);
    // The reason is a short code only (no provider message, no secrets), so a failed test can be diagnosed
    // from the browser's network tab: not_configured, resend_401 (bad key), resend_403/422 (domain not verified)…
    const reason = (e as { reason?: string })?.reason ?? 'send_failed';
    return json({ ok: false, error: 'mail', reason }, 502);
  }
  return json({ ok: true });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === '/api/kontakt' || url.pathname === '/api/kontakt/') {
      if (req.method !== 'POST') return json({ ok: false, error: 'method' }, 405);
      // Same-origin only: the form posts from our own pages.
      const origin = req.headers.get('Origin');
      if (origin && new URL(origin).host !== url.host) return json({ ok: false, error: 'origin' }, 403);
      return handleContact(req, env);
    }
    if (url.pathname.startsWith('/api/')) return json({ ok: false, error: 'not found' }, 404);
    return env.ASSETS.fetch(req);
  },
} satisfies ExportedHandler<Env>;
