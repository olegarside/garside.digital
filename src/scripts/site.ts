// Small progressive enhancements. Every section is fully readable without JavaScript.

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// 1) Typing headline ("Optimiere deine Rankings / Inhalte / …"), replaces Elementor's Animated Headline.
document.querySelectorAll<HTMLElement>('[data-words]').forEach((el) => {
  const words: string[] = JSON.parse(el.dataset.words || '[]');
  if (words.length < 2 || reduced) return;
  let w = 0, c = words[0].length, deleting = true;
  const tick = () => {
    const word = words[w];
    if (deleting) {
      c--;
      if (c <= 0) { deleting = false; w = (w + 1) % words.length; }
    } else {
      c++;
      if (c >= words[w].length) { deleting = true; el.textContent = words[w]; return void setTimeout(tick, 2200); }
    }
    el.textContent = (deleting ? word : words[w]).slice(0, Math.max(c, 0)) || '​';
    setTimeout(tick, deleting ? 45 : 85);
  };
  setTimeout(tick, 2200);
});

// 2) Lottie animations: lottie-web (light SVG renderer) is loaded only when an animation scrolls into view.
const lotties = document.querySelectorAll<HTMLElement>('[data-lottie]');
if (lotties.length) {
  const load = (el: HTMLElement) =>
    import('lottie-web/build/player/lottie_light').then(({ default: lottie }) => {
      const anim = lottie.loadAnimation({
        container: el,
        renderer: 'svg',
        loop: el.dataset.loop !== 'false',
        autoplay: !reduced,
        path: el.dataset.lottie,
        rendererSettings: { preserveAspectRatio: el.dataset.fit || 'xMidYMid meet', progressiveLoad: true },
      });
      if (el.dataset.reverse === 'true') {
        let dir = 1;
        anim.loop = false;
        anim.addEventListener('complete', () => { dir = -dir; anim.setDirection(dir as 1 | -1); anim.play(); });
      }
      if (reduced) anim.addEventListener('DOMLoaded', () => anim.goToAndStop(anim.totalFrames / 2, true));
      // Pause off-screen to save CPU on long pages.
      new IntersectionObserver(([e]) => (e.isIntersecting ? !reduced && anim.play() : anim.pause())).observe(el);
    });
  // Big scenes (home hero) wait until the page is idle, so they never compete with the first render.
  const afterLoad = (fn: () => void) => {
    const go = () => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 3000 }) : setTimeout(fn, 1500));
    document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true });
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target as HTMLElement;
      el.dataset.delay ? afterLoad(() => load(el)) : load(el);
    });
  }, { rootMargin: '200px' });
  lotties.forEach((el) => io.observe(el));
}

// 3) Carousels (industries, testimonials): native horizontal scroll-snap + arrow buttons + dots + autoplay.
document.querySelectorAll<HTMLElement>('[data-carousel]').forEach((root) => {
  const track = root.querySelector<HTMLElement>('.track')!;
  const slides = Array.from(track.children) as HTMLElement[];
  const dots = root.querySelector<HTMLElement>('.dots');
  const step = () => slides[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || '0');
  const go = (dir: number) => {
    const max = track.scrollWidth - track.clientWidth - 2;
    if (dir > 0 && track.scrollLeft >= max) track.scrollTo({ left: 0, behavior: 'smooth' });
    else if (dir < 0 && track.scrollLeft <= 2) track.scrollTo({ left: track.scrollWidth, behavior: 'smooth' });
    else track.scrollBy({ left: dir * step(), behavior: 'smooth' });
  };
  root.querySelector('.prev')?.addEventListener('click', () => go(-1));
  root.querySelector('.next')?.addEventListener('click', () => go(1));
  if (dots) {
    slides.forEach((_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `Zu Element ${i + 1}`);
      b.addEventListener('click', () => track.scrollTo({ left: i * step(), behavior: 'smooth' }));
      dots.append(b);
    });
    const mark = () => {
      const i = Math.round(track.scrollLeft / step());
      dots.querySelectorAll('button').forEach((b, j) => b.toggleAttribute('aria-current', j === i));
    };
    track.addEventListener('scroll', () => requestAnimationFrame(mark), { passive: true });
    mark();
  }
  if (!reduced && root.dataset.autoplay) {
    let paused = false;
    root.addEventListener('pointerenter', () => (paused = true));
    root.addEventListener('pointerleave', () => (paused = false));
    root.addEventListener('focusin', () => (paused = true));
    setInterval(() => { if (!paused && !document.hidden) go(1); }, Number(root.dataset.autoplay));
  }
});

// 4) Footer link "Cookie-Einstellungen" opens the Usercentrics second layer.
document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest?.('a[href$="#uc-settings"]');
  if (!a) return;
  e.preventDefault();
  const w = window as unknown as { __ucCmp?: { showSecondLayer?: () => void }; UC_UI?: { showSecondLayer?: () => void } };
  w.__ucCmp?.showSecondLayer?.() ?? w.UC_UI?.showSecondLayer?.();
});

// 5) Entrance animations like the Elementor ones (fadeInUp / fadeInLeft / fadeInRight, staggered cards).
// Only elements below the fold get them, so nothing visible on load is hidden (no LCP or CLS cost).
// Without JavaScript or with reduced motion everything simply stays visible.
if (!reduced && 'IntersectionObserver' in window) {
  const rules: [string, string, number?][] = [
    ['.split > :first-child, .contact .grid > :first-child', 'left'],
    ['.split > :last-child, .contact .grid > :last-child', 'right'],
    ['.grid4 > *, .cards > *, .plans > *, .tables > *, .steps > *, .points > *', 'up', 150],
    ['.section-head, .carousel, .cta .wrap > *', 'up'],
  ];
  const marked = new Set<Element>();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target as HTMLElement;
      el.classList.add('in');
      // Hand control back to the element's own transitions (e.g. card hover) once the entrance is done.
      setTimeout(() => { el.classList.remove('anim', 'up', 'left', 'right', 'in'); el.style.removeProperty('--d'); }, 1600);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  const fold = innerHeight;
  rules.forEach(([sel, dir, stagger]) => {
    document.querySelectorAll<HTMLElement>(`main ${sel.split(', ').join(', main ')}`).forEach((el) => {
      if (marked.has(el) || [...marked].some((m) => m.contains(el) || el.contains(m))) return;
      if (el.closest('.home-hero, .hero, .page-title') || el.getBoundingClientRect().top < fold) return;
      marked.add(el);
      const i = stagger && el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      if (i) el.style.setProperty('--d', `${Math.min(i, 4) * (stagger ?? 0)}ms`);
      el.classList.add('anim', dir);
      io.observe(el);
    });
  });
}

// 6) Mouse track (Elementor motion effect): elements with data-mouse-track drift with the pointer.
// Only for real mice, not touch, and not with reduced motion.
const tracked = document.querySelectorAll<HTMLElement>('[data-mouse-track]');
if (tracked.length && !reduced && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  let raf = 0;
  addEventListener('pointermove', (e) => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
      tracked.forEach((el) => {
        const k = Number(el.dataset.mouseTrack) * 200; // speed 0.3 → up to ±30px
        el.style.setProperty('--mx', `${(x * k).toFixed(1)}px`);
        el.style.setProperty('--my', `${(y * k).toFixed(1)}px`);
      });
    });
  }, { passive: true });
}
