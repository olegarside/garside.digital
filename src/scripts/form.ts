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
          widget = ts.render(box, { sitekey: key, language: 'de', appearance: 'interaction-only', action: 'kontakt' });
        }).catch(() => {});
      };
      form.addEventListener('focusin', start);
      form.addEventListener('pointerdown', start);
    }

    const show = (text: string, ok: boolean) => {
      msg.className = 'msg elementor-message ' + (ok ? 'elementor-message-success' : 'elementor-message-danger');
      msg.textContent = text;
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      msg.className = 'msg';
      msg.textContent = '';
      let first: HTMLElement | null = null;
      form.querySelectorAll<HTMLInputElement>('input[required]').forEach((i) => {
        const bad = !i.value.trim() || (i.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(i.value.trim()));
        i.setAttribute('aria-invalid', String(bad));
        if (bad && !first) first = i;
      });
      if (first) { (first as HTMLElement).focus(); show('Bitte fülle Name, E-Mail und Website aus.', false); return; }
      btn.disabled = true;
      const label = btn.textContent;
      btn.textContent = 'Wird gesendet …';
      try {
        const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Fehler');
        form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input:not([type=hidden]):not([type=checkbox]), textarea').forEach((i) => (i.value = ''));
        form.querySelectorAll<HTMLInputElement>('input[type=checkbox]').forEach((i) => (i.checked = false));
        show('Danke für deine Nachricht! Ich melde mich in Kürze bei dir.', true);
      } catch (err) {
        show(
          (err as Error).message === 'turnstile'
            ? 'Die Sicherheitsprüfung ist fehlgeschlagen. Bitte lade die Seite neu und versuche es noch einmal.'
            : 'Das hat leider nicht geklappt. Bitte versuche es erneut oder schreib mir direkt an ole@garside.digital.',
          false,
        );
      } finally {
        btn.disabled = false;
        btn.textContent = label;
        const ts = (window as unknown as { turnstile?: TS }).turnstile;
        if (ts && widget) ts.reset(widget);
      }
    });
  });
}
