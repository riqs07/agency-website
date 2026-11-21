/*
  fx.js - experimental scroll effects (fx.css is the still half). Load after the system scripts:
    <link rel="stylesheet" href="assets/fx/fx.css">
    <script src="assets/fx/lenis.min.js" defer></script>
    <script type="module" src="assets/fx/fx.js"></script>

  Switches, on <html>: data-fx="smooth curve reveal wind" (the default is all four; "off" is none).
    smooth  eased, weighted scrolling (Lenis; wheel and keyboard only, touch keeps native scrolling)
    curve   a short thick stroke that sweeps across behind a heading and turns one loop, drawn as it scrolls
            into view. Two by default (first section after the hero, last section); mark elements
            data-fx-line to choose the places yourself.
    reveal  every h2 rises line by line from behind its own edge when it comes into view
    wind    photographs come in warped, corners trailing as if blown, and settle flat;
            scrolling fast ruffles them again. Add data-fx-wind to any other box (a video too).

  Off under prefers-reduced-motion, with <html data-motion="off">, and in a headless screenshot
  (unless <html data-motion="live">), the same rules motion.js follows.
*/
const html = document.documentElement;
const main = document.querySelector('main');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const shot = /HeadlessChrome/.test(navigator.userAgent) && html.dataset.motion !== 'live';
const want = (html.dataset.fx ?? 'smooth curve reveal wind').split(/\s+/);
const on = name => want.includes(name);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const WIND_SEL = '.frame--photo, .pl-photo, [data-fx-wind]';
const HEAD_SEL = 'main h2, footer.closing h2';

if (main && !reduced && !shot && html.dataset.motion !== 'off' && !on('off')) start();

function start() {
  const ticks = [];                 // (time, scrollY, velocity) each frame
  const measures = [];              // re-read the layout

  /* ------------------------------------------------------------ smooth */
  let lenis = null;
  if (on('smooth') && typeof window.Lenis === 'function') {
    lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.9, anchors: true, autoRaf: false });
    // the mobile menu locks the page: let it
    new MutationObserver(() => document.body.classList.contains('nav-locked') ? lenis.stop() : lenis.start())
      .observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }

  /* ------------------------------------------------------------ reveal */
  if (on('reveal')) {
    const heads = [...document.querySelectorAll(HEAD_SEL)];
    heads.forEach(h => {
      // words only: an h2 with markup inside is left alone
      if (h.children.length) return;
      const words = h.textContent.trim().split(/\s+/);
      h.textContent = '';
      words.forEach((w, i) => {
        const outer = document.createElement('span'); outer.className = 'fx-w';
        const inner = document.createElement('span'); inner.textContent = w;
        outer.append(inner); h.append(outer);
        if (i < words.length - 1) h.append(' ');
      });
      h.classList.add('fx-h');
    });
    html.classList.add('fx-reveal');
    const show = h => {
      // the words on one line leave together, each line a beat after the one above
      let line = -1, top = null;
      h.querySelectorAll('.fx-w').forEach(w => {
        if (w.offsetTop !== top) { top = w.offsetTop; line++; }
        w.firstChild.style.setProperty('--fx-l', line);
      });
      h.classList.add('is-in');
    };
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -12% 0px', threshold: 0.2 });
    document.querySelectorAll('.fx-h').forEach(h => io.observe(h));
    // never leave a heading hidden: anything the observer missed shows after 4s on the page
    setTimeout(() => document.querySelectorAll('.fx-h:not(.is-in)').forEach(h => {
      const r = h.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) show(h);
    }), 4000);
  }

  /* ------------------------------------------------------------ rise */
  // (always on with the rest: the children of any [data-fx-rise] come up one after another, once)
  const risers = [...document.querySelectorAll('[data-fx-rise]')];
  if (risers.length) {
    risers.forEach(r => [...r.children].forEach((c, i) => c.style.setProperty('--fx-i', i)));
    html.classList.add('fx-rise');
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -18% 0px', threshold: 0.15 });
    risers.forEach(r => io.observe(r));
    setTimeout(() => risers.forEach(r => { const b = r.getBoundingClientRect(); if (b.top < innerHeight && b.bottom > 0) r.classList.add('is-in'); }), 4000);
  }

  /* ------------------------------------------------------------ curve */
  if (on('curve')) {
    main.classList.add('fx-main');
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'fx-curve'); svg.setAttribute('aria-hidden', 'true');
    main.prepend(svg);

    /*
      Not one line down the whole page: a short stroke behind a heading, where the text carries the page.
      Each stroke comes in from one edge above the heading, turns one loop behind it and leaves by the other
      edge below, drawn as that part of the page scrolls into view. By default there are two, behind the
      heading of the first section after the hero (the way in) and of the last section (the way out).
      To choose the places yourself, mark any elements data-fx-line; those are used instead.
    */
    const f = n => n.toFixed(1);
    const ease = x => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
    let strokes = [], mainTop = 0;

    const targets = () => {
      const marked = [...main.querySelectorAll('[data-fx-line]')];
      if (marked.length) return marked;
      const secs = [...main.children].filter(s => s.matches('section'));
      return [secs[1], secs[secs.length - 1]].filter((s, i, all) => s && all.indexOf(s) === i).map(s => s.querySelector('h2') || s);
    };

    const build = () => {
      const mr = main.getBoundingClientRect();
      const W = mr.width, H = main.offsetHeight;
      mainTop = mr.top + scrollY;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const was = strokes;
      svg.replaceChildren();
      strokes = targets().map((el, i) => {
        const hr = el.getBoundingClientRect();
        const cy = (hr.top + hr.bottom) / 2 - mr.top;
        const span = clamp(innerHeight * 0.42, 220, 380);       // how far above and below the heading the stroke runs
        const from = i % 2 ? -1 : 1, off = W * 0.08;            // the edge it comes in from; they alternate
        const a = [from > 0 ? W + off : -off, cy - span], b = [from > 0 ? -off : W + off, cy + span];
        const path = document.createElementNS(NS, 'path');
        // one S from edge to edge, upright where it leaves and arrives
        path.setAttribute('d', `M${f(a[0])} ${f(a[1])}C${f(a[0])} ${f(a[1] + span * 1.2)} ${f(b[0])} ${f(b[1] - span * 1.2)} ${f(b[0])} ${f(b[1])}`);
        svg.append(path);
        // then one loop turned into its middle: a full circle added to the line as it passes, eased in and out
        const L = path.getTotalLength(), mid = L / 2, r = clamp(W * 0.1, 46, 120), half = r * 1.7;
        const p = path.getPointAtLength(mid - 2), q = path.getPointAtLength(mid + 2), m = Math.hypot(q.x - p.x, q.y - p.y) || 1;
        const T = [(q.x - p.x) / m, (q.y - p.y) / m], N = [-T[1] * from, T[0] * from];
        const P = [];
        for (let l = 0; l <= L; l += Math.abs(l - mid) < half ? 1 : 6) {
          const base = path.getPointAtLength(l);
          const turn = Math.PI * 2 * ease((l - mid + half) / (half * 2)), s = Math.sin(turn) * r, v = (1 - Math.cos(turn)) * r;
          P.push([base.x + s * T[0] + v * N[0], base.y + s * T[1] + v * N[1]]);
        }
        let d = `M${f(P[0][0])} ${f(P[0][1])}`;
        for (let k = 1; k < P.length - 1; k++) d += `Q${f(P[k][0])} ${f(P[k][1])} ${f((P[k][0] + P[k + 1][0]) / 2)} ${f((P[k][1] + P[k + 1][1]) / 2)}`;
        path.setAttribute('d', d + `L${f(b[0])} ${f(b[1])}`);
        const total = path.getTotalLength();
        path.style.strokeDasharray = `${total} ${total}`;
        path.style.strokeDashoffset = total;
        return { path, total, top: a[1], bottom: b[1], drawn: was[i] ? Math.min(was[i].drawn, 1) : 0 };
      });
    };
    measures.push(build);
    ticks.push((t, y) => {
      strokes.forEach(s => {
        // it starts as its top comes into view and is finished by the time its end is two thirds of the way up the screen
        const aim = clamp((y - mainTop + innerHeight * 0.9 - s.top) / (s.bottom - s.top + innerHeight * 0.25), 0, 1);
        s.drawn += (aim - s.drawn) * 0.12;
        if (Math.abs(aim - s.drawn) < 0.0005) s.drawn = aim;
        s.path.style.strokeDashoffset = (s.total * (1 - s.drawn)).toFixed(1);
      });
    });
  }

  /* ------------------------------------------------------------ wind */
  if (on('wind')) {
    // where each corner sits when the gust is at full strength, as a share of the box (x of width, y of height)
    const GUST = [[0.08, 0.16], [-0.11, -0.03], [-0.16, -0.15], [0.03, -0.30]];
    const STIFF = [0.11, 0.075, 0.05, 0.09];        // each corner follows at its own pace, so the box ripples
    const DRAG = [0.05, 0.13, 0.03, 0.10];          // how far a fast scroll pushes each corner
    const PHASE = [0, 1.7, 3.1, 4.4];
    const items = [...document.querySelectorAll(WIND_SEL)].map(el => {
      el.classList.add('fx-wind');
      return { el, top: 0, w: 0, h: 0, c: [[0, 0], [0, 0], [0, 0], [0, 0]], still: true, seed: Math.random() * 6 };
    });
    const measure = () => items.forEach(it => {
      const was = it.el.style.transform; it.el.style.transform = 'none';
      const r = it.el.getBoundingClientRect();
      it.top = r.top + scrollY; it.w = r.width; it.h = r.height;
      it.el.style.transform = was;
    });
    measures.push(measure);

    // the matrix that carries the box's four corners to four given points
    const warp = (w, h, p) => {
      const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p;
      const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3;
      const dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3;
      const den = dx1 * dy2 - dx2 * dy1;
      if (Math.abs(den) < 1e-6) return 'none';
      const g = (sx * dy2 - dx2 * sy) / den, k = (dx1 * sy - sx * dy1) / den;
      const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
      const f = n => +n.toFixed(6);
      return `matrix3d(${f(a / w)},${f(d / w)},0,${f(g / w)},${f(b / h)},${f(e / h)},0,${f(k / h)},0,0,1,0,${f(x0)},${f(y0)},0,1)`;
    };

    ticks.push((t, y, vel) => {
      const vh = innerHeight;
      const small = innerWidth < 640 ? 0.6 : 1;
      const push = clamp(vel / 70, -1, 1);          // scroll speed, -1 to 1
      items.forEach(it => {
        if (!it.w) return;
        const from = it.top - y;                    // the box's top, from the top of the screen
        const near = from < vh * 1.3 && from + it.h > -vh * 0.3;
        if (!near) { if (!it.still) { it.el.style.transform = ''; it.c.forEach(c => { c[0] = c[1] = 0; }); it.still = true; } return; }
        // 0 as its top edge shows at the bottom of the screen, 1 once it has risen into place
        const enter = clamp((vh - from) / (vh * 0.62 + it.h * 0.25), 0, 1);
        const gust = Math.pow(1 - enter, 1.6) * small;
        const life = gust + Math.abs(push) * 0.5;   // how much air is moving
        let moving = false;
        const pts = it.c.map((c, i) => {
          const flutter = Math.sin(t * 0.0023 + PHASE[i] + it.seed) * 0.022 * life;
          const tx = (GUST[i][0] * gust + flutter) * it.w;
          const ty = (GUST[i][1] * gust + Math.cos(t * 0.0019 + PHASE[i] * 1.3 + it.seed) * 0.02 * life - push * DRAG[i] * small) * it.h + gust * it.h * 0.18;
          c[0] += (tx - c[0]) * STIFF[i]; c[1] += (ty - c[1]) * STIFF[i];
          if (Math.abs(c[0]) > 0.15 || Math.abs(c[1]) > 0.15) moving = true;
          return [(i === 1 || i === 2 ? it.w : 0) + c[0], (i > 1 ? it.h : 0) + c[1]];
        });
        if (moving) { it.el.style.transform = warp(it.w, it.h, pts); it.still = false; }
        else if (!it.still) { it.el.style.transform = ''; it.still = true; }
      });
    });
  }

  /* ------------------------------------------------------------ the one loop */
  const measureAll = () => measures.forEach(m => m());
  let queued = 0;
  const remeasure = () => { clearTimeout(queued); queued = setTimeout(measureAll, 120); };
  measureAll();
  addEventListener('resize', remeasure);
  addEventListener('load', remeasure);
  document.fonts?.ready.then(remeasure);
  new ResizeObserver(remeasure).observe(main);     // a section that changes height moves everything below it

  let lastY = scrollY, vel = 0;
  const frame = t => {
    lenis?.raf(t);
    const y = scrollY;
    vel += ((y - lastY) - vel) * 0.25; lastY = y;
    ticks.forEach(fn => fn(t, y, vel));
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
