// Shared by the hero prototypes. Builds an optional loading screen, then adds .is-in to <html> and
// fires "hero:in" so each page can start its own intro.
// Loading screens: "quote" (default: a short line, held long enough to read), "none" or "counter" (0 to 100
// while images load). Pick one with ?pre=none or ?pre=counter in the address, or data-preloader on <body>.
(() => {
  const html = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;


  const done = () => { html.classList.add('is-in'); html.classList.remove('is-loading'); window.dispatchEvent(new Event('hero:in')); };
  const mode = new URLSearchParams(location.search).get('pre') || document.body.dataset.preloader || 'quote';
  if (reduce || mode === 'none') { requestAnimationFrame(done); return; }

  if (mode === 'quote') {
    // the line rises in, holds about 0.9 s, slips out the top, and the screen lifts away
    html.classList.add('is-loading');
    const q = document.createElement('div');
    q.className = 'hx-quote'; q.setAttribute('aria-hidden', 'true');
    q.innerHTML = `<p><span>${document.body.dataset.quote || 'AI, made <em>simple.</em>'}</span></p>`;
    document.body.append(q);
    requestAnimationFrame(() => requestAnimationFrame(() => q.classList.add('is-shown')));
    setTimeout(() => q.classList.add('is-leaving'), 1300);
    setTimeout(() => { q.classList.add('is-done'); done(); }, 1650);
    setTimeout(() => q.remove(), 2700);
    return;
  }

  html.classList.add('is-loading');
  const pre = document.createElement('div');
  pre.className = 'hx-pre'; pre.setAttribute('aria-hidden', 'true');
  pre.innerHTML = `<div class="hx-pre__brand"><i></i>Steele Software</div><div class="hx-pre__line"><b></b></div>
    <div class="hx-pre__count"><span>0</span></div><div class="hx-pre__word">AI training<br>Raleigh, NC</div>`;
  document.body.append(pre);
  const num = pre.querySelector('.hx-pre__count span');

  // real progress = share of images loaded; shown progress eases toward it but never faster than the minimum time
  const imgs = [...document.images].filter((i) => !i.complete);
  let loaded = 0; const total = Math.max(1, imgs.length);
  imgs.forEach((i) => { const f = () => { loaded++; }; i.addEventListener('load', f, { once: true }); i.addEventListener('error', f, { once: true }); });
  const t0 = performance.now(); const MIN = 1600;
  let shown = 0, last = t0;
  (function tick(now) {
    const dt = Math.min(0.25, (now - last) / 1000); last = now;
    const real = imgs.length && now - t0 < 4000 ? loaded / total : 1; // never wait more than 4 s
    const timeCap = Math.min(1, (now - t0) / MIN);
    const target = Math.min(real, timeCap);
    shown += (target - shown) * (1 - Math.exp(-dt * 9)); // eases by time, so a slow frame rate doesn't stretch it
    if (target === 1 && shown > 0.99) shown = 1;
    num.textContent = Math.round(shown * 100);
    pre.style.setProperty('--p', shown);
    if (shown < 1) return requestAnimationFrame(tick);
    setTimeout(() => pre.classList.add('is-out'), 150);
    setTimeout(() => { pre.classList.add('is-done'); done(); }, 550);
    setTimeout(() => pre.remove(), 1800);
  })(t0);
})();
