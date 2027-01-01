// The example work on Training and Enablement: the clip player, the gallery filter, the before-and-after picker,
// and links that write an idea into the booking form. Each one does nothing if its markup is missing.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const press = (all, on) => all.forEach((b) => b.setAttribute('aria-pressed', String(b === on)));

  /* clips: four scenes each, drawn live on the page (no video files). They play while on screen, then move to the next clip. */
  document.querySelectorAll('.films').forEach((root) => {
    const SCENE = 4600;
    const films = [...root.querySelectorAll('.film')], picks = [...root.querySelectorAll('[data-film-pick]')];
    const segs = root.querySelector('.film__segs'), play = root.querySelector('.film__play'), box = root.querySelector('.film__box');
    let f = 0, s = 0, t = 0, last = 0, raf = 0, seen = false, playing = !reduce;
    const scenes = () => [...films[f].querySelectorAll('.fs')];
    const bars = () => [...segs.querySelectorAll('i')].forEach((b, i) => { b.style.transform = `scaleX(${i < s ? 1 : i > s ? 0 : playing ? t / SCENE : 1})`; });
    const show = () => { scenes().forEach((x, i) => x.classList.toggle('is-on', i === s)); bars(); };
    const open = (n) => {
      f = n; s = 0; t = 0;
      films.forEach((x, i) => { x.hidden = i !== f; });
      press(picks, picks[f]); box.dataset.tint = films[f].dataset.tone;
      segs.replaceChildren(...scenes().map((_, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Part ${i + 1} of ${scenes().length}`);
        b.innerHTML = '<span><i></i></span>'; b.addEventListener('click', () => { s = i; t = 0; show(); }); return b;
      }));
      show();
    };
    const loop = (now) => {
      raf = 0; if (!playing || !seen) return;
      t += last ? Math.min(1000, now - last) : 0; last = now;
      if (t >= SCENE) { t = 0; if (s < scenes().length - 1) { s++; show(); } else open((f + 1) % films.length); }
      bars(); raf = requestAnimationFrame(loop);
    };
    const run = () => { root.classList.toggle('is-playing', playing); play.setAttribute('aria-label', playing ? 'Pause' : 'Play'); last = 0; if (playing && seen && !raf) raf = requestAnimationFrame(loop); bars(); };
    play.addEventListener('click', () => { playing = !playing; run(); });
    picks.forEach((b, i) => b.addEventListener('click', () => { open(i); }));
    new IntersectionObserver(([en]) => { seen = en.isIntersecting; run(); }, { threshold: .25 }).observe(box);
    open(0); run();
  });

  /* gallery filter */
  const filters = [...document.querySelectorAll('[data-gal]')], apps = [...document.querySelectorAll('.gal article')];
  filters.forEach((b) => b.addEventListener('click', () => { press(filters, b); apps.forEach((a) => { a.hidden = b.dataset.gal !== 'all' && a.dataset.for !== b.dataset.gal; }); }));

  /* before and after */
  document.querySelectorAll('.ba').forEach((root) => {
    const picks = [...root.querySelectorAll('[data-ba-pick]')], box = root.querySelector('.ba__box');
    picks.forEach((b) => b.addEventListener('click', () => {
      press(picks, b); box.dataset.tint = b.dataset.tone;
      root.querySelectorAll('.ba__one').forEach((x) => { const on = x.dataset.ba === b.dataset.baPick; x.hidden = !on; x.classList.toggle('is-swap', on); });
    }));
  });

  document.querySelectorAll('[data-fill]').forEach((a) => a.addEventListener('click', () => {
    const f = document.getElementById('f-help');
    if (f) { f.value = a.dataset.fill; f.dispatchEvent(new Event('input', { bubbles: true })); }
  }));
})();
