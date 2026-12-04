// Contact form: client-side validation, lazy Cloudflare Turnstile, submit via fetch to the Worker (/api/kontakt).
// Success/error elements use Elementor's class names so the existing GTM triggers keep working unchanged.

let turnstile: Promise<void> | null = null;
function loadTurnstile(): Promise<void> {
  turnstile ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('turnstile'));
    document.head.append(s);
  });
  return turnstile;
}

const en = document.documentElement.lang.startsWith('en');
const tx = en
  ? {
      direct: 'Feel free to email me directly at ', name: 'Please enter your name.', email: 'Please enter your email address.',
      emailBad: 'This email address looks incomplete.', sending: 'Sending …', fallback: 'no selection',
      ok: 'Thanks for your message! I will get back to you within 1–2 business days.',
      turnstile: 'The security check failed. Please reload the page and try again.', failed: 'Sorry, that did not work. Please try again.',
    }
  : {
      direct: 'Schreib mir gern direkt an ', name: 'Bitte gib deinen Namen an.', email: 'Bitte gib deine E-Mail-Adresse an.',
      emailBad: 'Diese E-Mail-Adresse sieht unvollständig aus.', sending: 'Wird gesendet …', fallback: 'keine Auswahl',
      ok: 'Danke für deine Nachricht! Ich melde mich innerhalb von 1–2 Werktagen bei dir.',
      turnstile: 'Die Sicherheitsprüfung ist fehlgeschlagen. Bitte lade die Seite neu und versuche es noch einmal.',
      failed: 'Das hat leider nicht geklappt. Bitte versuche es erneut.',
    };

type TS = { render: (el: HTMLElement, o: object) => string; reset: (id: string) => void };

export function initForms() {
  document.querySelectorAll<HTMLFormElement>('form.elementor-form:not([data-ready])').forEach((form) => {
    form.dataset.ready = '1';
    const key = form.dataset.sitekey;
    const box = form.querySelector<HTMLElement>('.ts')!;
    const msg = form.querySelector<HTMLElement>('.msg')!;
    const btn = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
    let widget: string | null = null;

    // Load Turnstile only once someone starts using the form: no contact with Cloudflare's challenge service before
    // the visitor actually asks for the contact feature (§ 25 Abs. 2 Nr. 2 TDDDG), and ~100 KB less on every page view.
    if (key) {
      const start = () => {
        form.removeEventListener('focusin', start);
        form.removeEventListener('pointerdown', start);
        loadTurnstile().then(() => {
          const ts = (window as unknown as { turnstile: TS }).turnstile;
          widget = ts.render(box, { sitekey: key, language: en ? 'en' : 'de', appearance: 'interaction-only', action: 'kontakt' });
        }).catch(() => {});
      };
      form.addEventListener('focusin', start);
      form.addEventListener('pointerdown', start);
    }

    const show = (text: string, ok: boolean) => {
      msg.className = 'msg elementor-message ' + (ok ? 'elementor-message-success' : 'elementor-message-danger');
      msg.textContent = text;
    };
    const fail = (lead: string) => {
      msg.className = 'msg elementor-message elementor-message-danger';
      msg.textContent = lead + ' ';
      const a = document.createElement('a');
      a.href = 'mailto:ole@garside.digital';
      a.textContent = 'ole@garside.digital';
      msg.append(tx.direct, a, '.');
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      msg.className = 'msg';
      msg.textContent = '';
      let first: HTMLInputElement | null = null;
      form.querySelectorAll<HTMLInputElement>('input[required]').forEach((i) => {
        const v = i.value.trim();
        const text = !v ? (i.type === 'email' ? tx.email : tx.name)
          : i.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? tx.emailBad : '';
        i.setAttribute('aria-invalid', String(!!text));
        const err = document.getElementById(`${i.id}-err`);
        if (err) err.textContent = text;
        if (text && !first) first = i;
      });
      if (first) { (first as HTMLInputElement).focus(); return; }
      btn.disabled = true;
      const label = btn.textContent;
      btn.textContent = tx.sending;
      try {
        const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Fehler');
        const services = Array.from(form.querySelectorAll<HTMLInputElement>('input[name=services]:checked')).map((i) => i.value);
        (window as unknown as { dataLayer?: object[] }).dataLayer?.push({
          event: 'generate_lead',
          form_name: form.getAttribute('name') || 'Kontakt',
          form_services: services.join(', ') || tx.fallback,
        });
        form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input:not([type=hidden]):not([type=checkbox]), textarea').forEach((i) => (i.value = ''));
        form.querySelectorAll<HTMLInputElement>('input[type=checkbox]').forEach((i) => (i.checked = false));
        show(tx.ok, true);
      } catch (err) {
        fail((err as Error).message === 'turnstile' ? tx.turnstile : tx.failed);
      } finally {
        btn.disabled = false;
        btn.textContent = label;
        const ts = (window as unknown as { turnstile?: TS }).turnstile;
        if (ts && widget) ts.reset(widget);
      }
    });
  });
}
