// Dev tool (not part of the build). Converts a Lottie JSON into a self-contained SVG with native SMIL animations (no JS at runtime).
// Renders every frame with lottie-web in Chromium, records all attributes, keeps the ones that change and
// writes them as <animate>/<animateTransform>. Usage: node lot2svg.js in.json out.svg [--reverse] [--static out-static.svg] [--static-frame N]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const [, , inFile, outFile, ...rest] = process.argv;
const reverse = rest.includes('--reverse');
const step = rest.includes('--step') ? +rest[rest.indexOf('--step') + 1] : 1; // sample every n-th frame
const staticOut = rest.includes('--static') ? rest[rest.indexOf('--static') + 1] : null;
const cssFile = rest.includes('--css') ? rest[rest.indexOf('--css') + 1] : null; // extra <style>, e.g. dark-mode colours
const staticFrame = rest.includes('--static-frame') ? +rest[rest.indexOf('--static-frame') + 1] : null;
const TOL = rest.includes('--tol') ? +rest[rest.indexOf('--tol') + 1] : 0.4; // max deviation (user units, degrees, scale/opacity in %) when dropping samples

const lottieSrc = fs.readFileSync(require.resolve('lottie-web/build/player/lottie_light.min.js'), 'utf8');
const data = JSON.parse(fs.readFileSync(inFile, 'utf8'));

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.setContent(`<div id=c style="width:${data.w}px;height:${data.h}px"></div>`);
  await p.addScriptTag({ content: lottieSrc });
  const res = await p.evaluate(async ([data, step]) => {
    const anim = lottie.loadAnimation({ container: document.getElementById('c'), renderer: 'svg', loop: false, autoplay: false, animationData: data,
      rendererSettings: { preserveAspectRatio: 'xMidYMid meet', progressiveLoad: false } });
    await new Promise((r) => (anim.isLoaded ? r() : anim.addEventListener('DOMLoaded', r)));
    const svg = document.querySelector('#c svg');
    const frames = Math.round(anim.totalFrames);
    const els = [...svg.querySelectorAll('*')];
    const samples = []; // samples[f][i] = {attr: value}
    for (let f = 0; f < frames; f += step) {
      anim.goToAndStop(f, true);
      samples.push(els.map((e) => { const o = {}; for (const a of e.attributes) o[a.name] = a.value; return o; }));
    }
    els.forEach((e, i) => e.setAttribute('data-i', i));
    // Drop elements that are hidden in every frame (e.g. layers outside their in/out points).
    const hidden = (i) => samples.every((s) => /display:\s*none/.test(s[i].style || '') || s[i].display === 'none');
    els.forEach((e, i) => { if (hidden(i) && e.isConnected) e.remove(); });
    // Drop defs that nothing references any more.
    for (let pass = 0; pass < 3; pass++) {
      const html = svg.outerHTML;
      svg.querySelectorAll('defs > [id]').forEach((d) => { if (!html.includes('#' + d.id + ')') && !html.includes('"#' + d.id + '"')) d.remove(); });
    }
    return { frames, fr: anim.frameRate, svg: svg.outerHTML, samples };
  }, [data, step]);
  await b.close();

  const { frames, fr, samples } = res;
  // Lottie writes float32 noise (0.029999999329447746): round every number, 3 decimals below 10, else 2.
  const round = (v) => v.replace(/-?\d*\.\d+(?:e-?\d+)?/gi, (x) => { const n = +x; const r = Math.abs(n) < 10 ? Math.round(n * 1000) / 1000 : Math.round(n * 100) / 100; return String(Object.is(r, -0) ? 0 : r); });
  samples.forEach((s) => s.forEach((o) => { for (const k in o) if (k !== 'data-i' && k !== 'href' && k !== 'xlink:href') o[k] = round(o[k]); }));
  let svg = res.svg;
  const n = samples[0].length;
  const dur = Math.round(frames / fr * (reverse ? 2 : 1) * 1000) / 1000;
  const num = (s) => (s.match(/-?\d*\.?\d+(?:e-?\d+)?/gi) || []).map(Number);
  const r2 = (x) => Math.round(x * 100) / 100;

  // Ramer–Douglas–Peucker on multi-channel series: keep sample indices needed for linear interpolation.
  function keep(series) {
    const N = series.length, k = new Set([0, N - 1]);
    const rec = (a, z) => {
      let worst = -1, wi = -1;
      for (let i = a + 1; i < z; i++) {
        const t = (i - a) / (z - a);
        let dev = 0;
        for (let c = 0; c < series[i].length; c++) dev = Math.max(dev, Math.abs(series[a][c] + (series[z][c] - series[a][c]) * t - series[i][c]));
        if (dev > worst) { worst = dev; wi = i; }
      }
      if (worst > TOL) { k.add(wi); rec(a, wi); rec(wi, z); }
    };
    rec(0, N - 1);
    return [...k].sort((x, y) => x - y);
  }
  // Ping-pong: forward frames then the same frames backwards (last frame not doubled).
  const timeline = (vals) => (reverse ? vals.concat(vals.slice(0, -1).reverse()) : vals);

  function decompose(m) {
    const [a, b, c, d, e, f] = m;
    const sx = Math.hypot(a, b), th = Math.atan2(b, a);
    const sy = -c * Math.sin(th) + d * Math.cos(th);
    const sk = Math.abs(sy) < 1e-9 ? 0 : Math.atan((c * Math.cos(th) + d * Math.sin(th)) / sy);
    return [e, f, th * 180 / Math.PI, sk * 180 / Math.PI, sx, sy];
  }

  const anims = {}; // element index -> markup
  const baseAttrs = {}; // element index -> attributes to set to the frame-0 value (already in markup)
  let animCount = 0;
  for (let i = 0; i < n; i++) {
    const names = new Set();
    samples.forEach((s) => Object.keys(s[i]).forEach((k) => names.add(k)));
    let out = '';
    for (const name of names) {
      let vals = samples.map((s) => s[i][name] ?? (name === 'transform' ? 'matrix(1,0,0,1,0,0)' : null));
      if (vals.every((v) => v === vals[0])) continue;
      if (name === 'style') {
        // SMIL cannot animate the style attribute; lottie only toggles "display: none" there → animate display.
        const disp = vals.map((v) => (/display:\s*none/.test(v || '') ? 'none' : 'inline'));
        const idx = [0];
        for (let j = 1; j < disp.length; j++) if (disp[j] !== disp[j - 1]) idx.push(j);
        const tl = timeline(disp), tidx = [0];
        for (let j = 1; j < tl.length; j++) if (tl[j] !== tl[j - 1]) tidx.push(j);
        const kt2 = (k) => Math.round(k / (tl.length - 1) * 1e5) / 1e5;
        out += `<animate attributeName="display" calcMode="discrete" values="${tidx.map((j) => tl[j]).join(';')}" keyTimes="${tidx.map(kt2).join(';')}" dur="${dur}s" repeatCount="indefinite"/>`;
        animCount++;
        continue;
      }
      vals = timeline(vals);
      const N = vals.length;
      const kt = (idx) => +(idx / (N - 1)).toFixed(5);
      if (name === 'transform' && vals.every((v) => v && v.startsWith('matrix('))) {
        let series = vals.map((v) => decompose(num(v)));
        for (let j = 1; j < series.length; j++) { // unwrap rotation
          while (series[j][2] - series[j - 1][2] > 180) series[j][2] -= 360;
          while (series[j][2] - series[j - 1][2] < -180) series[j][2] += 360;
        }
        const idx = keep(series.map((s) => [s[0], s[1], s[2], s[3], s[4] * 100, s[5] * 100]));
        const times = idx.map(kt).join(';');
        const part = (type, f, add) => `<animateTransform attributeName="transform" type="${type}" values="${idx.map((j) => f(series[j])).join(';')}" keyTimes="${times}" dur="${dur}s" repeatCount="indefinite"${add ? ' additive="sum"' : ''}/>`;
        out += part('translate', (s) => `${r2(s[0])} ${r2(s[1])}`, false)
          + (series.some((s) => Math.abs(s[2]) > 0.01) ? part('rotate', (s) => r2(s[2]), true) : '')
          + (series.some((s) => Math.abs(s[3]) > 0.01) ? part('skewX', (s) => r2(s[3]), true) : '')
          + (series.some((s) => Math.abs(s[4] - 1) > 0.0005 || Math.abs(s[5] - 1) > 0.0005) ? part('scale', (s) => `${Math.round(s[4] * 1e4) / 1e4} ${Math.round(s[5] * 1e4) / 1e4}`, true) : '');
        animCount++;
        continue;
      }
      // Numeric attribute with identical structure in every frame → linear; anything else → discrete.
      const shapes = vals.map((v) => (v ?? '').replace(/-?\d*\.?\d+(?:e-?\d+)?/gi, '#'));
      const linear = vals.every((v) => v !== null) && shapes.every((s) => s === shapes[0]) && num(vals[0]).length > 0;
      if (linear) {
        const series = vals.map((v) => num(v).map((x) => (name.includes('opacity') ? x * 100 : x)));
        const idx = keep(series);
        out += `<animate attributeName="${name}" values="${idx.map((j) => vals[j]).join(';')}" keyTimes="${idx.map(kt).join(';')}" dur="${dur}s" repeatCount="indefinite"/>`;
      } else {
        const idx = [0];
        for (let j = 1; j < N; j++) if (vals[j] !== vals[j - 1]) idx.push(j);
        const v = (x) => (x === null ? (name === 'style' ? '' : 'inherit') : x);
        out += `<animate attributeName="${name}" calcMode="discrete" values="${idx.map((j) => v(vals[j])).join(';')}" keyTimes="${idx.map(kt).join(';')}" dur="${dur}s" repeatCount="indefinite"/>`;
      }
      animCount++;
    }
    if (out) anims[i] = out;
  }

  // Insert animations as children of their elements. Elements are serialized with data-i markers.
  svg = svg.replace(/<([a-zA-Z]+)([^>]*?) data-i="(\d+)"([^>]*?)(\/?)>/g, (m, tag, a1, i, a2, selfClose) => {
    const inner = anims[i];
    // Inline style would override the animated display presentation attribute: drop "display" from it.
    const clean = (a) => a.replace(/ style="([^"]*)"/, (m, st) => { const r = st.replace(/display:\s*\w+;?\s*/g, '').trim(); return r ? ` style="${r}"` : ''; });
    const open = `<${tag}${clean(a1)}${clean(a2)}`;
    if (!inner) return open + (selfClose ? '/>' : '>');
    return selfClose ? `${open}>${inner}</${tag}>` : `${open}>${inner}`;
  });
  // lottie-web's layout styles are not needed in a standalone file.
  svg = svg.replace(/ style="width: 100%; height: 100%; transform: translate3d\(0px, 0px, 0px\); content-visibility: visible;"/, '')
    .replace(/^<svg (?![^>]*xmlns:xlink)/, '<svg xmlns:xlink="http://www.w3.org/1999/xlink" ')
    .replace(/ preserveAspectRatio="xMidYMid meet"/, '');
  if (!svg.includes('xmlns="http://www.w3.org/2000/svg"')) svg = svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
  // The CSS can target "#dark:target ~ *" (see design/lottie/hero-scene.dark.css): the empty #dark group is its anchor.
  const style = cssFile ? `<style>${fs.readFileSync(cssFile, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim()}</style><g id="dark"></g>` : '';
  if (style) svg = svg.replace(/^(<svg[^>]*>)/, `$1${style}`);
  fs.writeFileSync(outFile, svg);
  console.log(path.basename(outFile), 'frames', frames, 'fps', fr, 'animations', animCount, 'bytes', svg.length);

  if (staticOut) {
    // Static frame (for prefers-reduced-motion): same markup without animation elements, values at the chosen frame.
    const f = staticFrame ?? 0;
    let st = res.svg.replace(/<([a-zA-Z]+)([^>]*?) data-i="(\d+)"([^>]*?)(\/?)>/g, (m, tag, a1, i, a2, sc) => {
      const at = samples[f][i];
      const attrs = Object.entries(at).filter(([k]) => k !== 'data-i').map(([k, v]) => ` ${k}="${v.replace(/"/g, '&quot;')}"`).join('');
      return `<${tag}${attrs}${sc ? '/>' : '>'}`;
    });
    st = st.replace(/ style="width: 100%; height: 100%; transform: translate3d\(0px, 0px, 0px\); content-visibility: visible;"/, '').replace(/ preserveAspectRatio="xMidYMid meet"/, '');
    if (!st.includes('xmlns="http://www.w3.org/2000/svg"')) st = st.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
    if (!st.includes('xmlns:xlink')) st = st.replace(/^<svg (?![^>]*xmlns:xlink)/, '<svg xmlns:xlink="http://www.w3.org/1999/xlink" ');
    if (style) st = st.replace(/^(<svg[^>]*>)/, `$1${style}`);
    fs.writeFileSync(staticOut, st);
    console.log(path.basename(staticOut), 'bytes', st.length);
  }
})();
