// Section lab: behaviour for the samples on lab.html. Each block below runs one sample and does nothing if that
// sample is not on the page, so a sample can be lifted out with its block. With reduced motion, numbers jump to
// their final value, text appears at once, and the moving samples (words, dots) stand still.

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

/* run fn once, the first time el scrolls into view */
function onView(el, fn) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.disconnect(); fn(); } }), { rootMargin: '0px 0px -15% 0px' });
  io.observe(el);
}
/* animate a number from one value to another, calling draw with each step */
function tween(from, to, ms, draw) {
  if (still) return draw(to);
  const t0 = performance.now();
  const step = now => {
    const k = Math.min(1, (now - t0) / ms);
    draw(from + (to - from) * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
/* a number that chases its target smoothly, for values that change many times a second (a dragged slider) */
function follower(draw) {
  let cur = 0, target = 0, raf = 0;
  const tick = () => {
    cur += (target - cur) * .2;
    if (Math.abs(target - cur) < .5) { cur = target; raf = 0; return draw(cur); }
    draw(cur); raf = requestAnimationFrame(tick);
  };
  return v => { target = v; if (still) { cur = v; draw(v); } else if (!raf) raf = requestAnimationFrame(tick); };
}
/* the pill switch: marks the pressed button, slides the marker under it, and reports the choice */
function seg(el, pick) {
  const btns = $$('button', el), pill = $('.seg__pill', el);
  const place = () => {
    const on = btns.find(b => b.getAttribute('aria-pressed') === 'true');
    if (on) { pill.style.width = on.offsetWidth + 'px'; pill.style.transform = `translateX(${on.offsetLeft}px)`; }
  };
  btns.forEach(b => b.addEventListener('click', () => {
    btns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    place(); pick(b.dataset.v);
  }));
  place(); addEventListener('resize', place);
  if (document.fonts) document.fonts.ready.then(place);
}
const minutes = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? (r ? `${h}h ${String(r).padStart(2, '0')}m` : `${h}h`) : `${r}m`; };

/* 01 the same day, with and without AI */
{
  const day = $('[data-day]');
  if (day) {
    const rows = $$('.day__rows li', day), total = $('[data-day-total]', day);
    const sum = k => rows.reduce((s, r) => s + Number(r.dataset[k]), 0);
    let cur = 'a';
    rows.forEach((r, i) => {
      r.style.setProperty('--a', r.dataset.a); r.style.setProperty('--b', r.dataset.b); r.style.setProperty('--i', i);
      $('.day__min', r).textContent = minutes(r.dataset.a);
    });
    total.textContent = minutes(sum('a'));
    $('[data-day-back]', day).textContent = minutes(sum('a') - sum('b')) + ' back';
    seg($('.seg', day), v => {
      const next = v === 'on' ? 'b' : 'a';
      if (next === cur) return;
      day.classList.toggle('is-on', next === 'b');
      rows.forEach(r => { const label = $('.day__min', r); tween(Number(r.dataset[cur]), Number(r.dataset[next]), 900, x => { label.textContent = minutes(x); }); });
      tween(sum(cur), sum(next), 1000, x => { total.textContent = minutes(x); });
      cur = next;
    });
  }
}

/* 02 prompt builder: switch parts of the prompt on and off, and the answer changes with it */
{
  const pb = $('[data-pb]');
  if (pb) {
    const btns = $$('[data-pb-part]', pb), ans = $('[data-pb-ans]', pb), spark = $('.cl__spark', pb);
    const pips = $$('.pb__pips i', pb), left = $('[data-pb-left]', pb), empty = $('.pb__empty', pb);
    const state = () => Object.fromEntries(btns.map(b => [b.dataset.pbPart, b.getAttribute('aria-pressed') === 'true']));
    const answer = s => {
      if (!s.task) return (s.context || s.tone || s.format) ? 'Thanks for the details. What would you like me to do with them?' : '';
      const core = s.context ? 'We fix bikes at your home or office in Raleigh. A tune-up starts at $85 and takes about an hour.' : 'We fix all kinds of bikes for all kinds of riders.';
      return (s.tone ? '' : 'Welcome to the ultimate bike repair experience! ') + core
        + (s.format ? '' : ' Our dedicated team of professionals is committed to excellence in every aspect of bicycle care, from brakes and gears to wheels and frames, and so much more.')
        + (s.tone ? '' : ' Get ready to fall in love with your ride all over again!');
    };
    let timer;
    const render = first => {
      const s = state(), n = Object.values(s).filter(Boolean).length;
      $$('.pb__seg', pb).forEach(part => part.classList.toggle('is-on', s[part.dataset.seg]));
      empty.hidden = n > 0;
      pips.forEach((p, i) => p.classList.toggle('is-on', i < 4 - n));
      left.textContent = n === 4 ? 'Nothing left to guess' : `${4 - n} of 4 left to guess`;
      const text = answer(s);
      const put = () => { ans.textContent = text; spark.hidden = !text; };
      if (first || still) return put();
      ans.classList.add('is-out'); clearTimeout(timer);
      timer = setTimeout(() => { put(); ans.classList.remove('is-out'); }, 160);
    };
    btns.forEach(b => b.addEventListener('click', () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); render(); }));
    render(true);
  }
}

/* 03 time-back calculator */
{
  const calc = $('[data-calc]');
  if (calc) {
    const hours = $('[data-calc-hours]', calc), share = $('[data-calc-share]', calc);
    const big = $('[data-calc-big]', calc), weeks = $('[data-calc-weeks]', calc);
    const show = follower(x => { big.textContent = Math.round(x); });
    const fill = r => r.style.setProperty('--fill', ((r.value - r.min) / (r.max - r.min) * 100) + '%');
    const run = () => {
      fill(hours); fill(share);
      $('[data-calc-hours-out]', calc).textContent = `${hours.value} hours`;
      $('[data-calc-share-out]', calc).textContent = `${share.value}%`;
      const back = Math.round(hours.value * share.value / 100 * 48);
      show(back);
      const w = Math.round(back / 40 * 2) / 2;
      weeks.textContent = w < 1 ? 'Under one working week' : w === 1 ? 'About one working week' : `About ${w} working weeks`;
    };
    hours.addEventListener('input', run); share.addEventListener('input', run);
    run();
  }
}

/* 04 steps with a picture that stays put: the step crossing the middle of the screen is the active one */
{
  const ss = $('[data-ss]');
  if (ss) {
    const steps = $$('.ss__steps li', ss), vis = $$('.ss__vis', ss);
    const set = i => { steps.forEach((s, j) => s.classList.toggle('is-on', j === i)); vis.forEach((v, j) => v.classList.toggle('is-on', j === i)); };
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) set(steps.indexOf(e.target)); }), { rootMargin: '-48% 0px -48% 0px' });
    steps.forEach(s => io.observe(s));
    set(0);
  }
}

/* 05 pick your trade */
{
  const TRADES = {
    shop: ['Write product descriptions from a photo and three facts', 'Reply to a supplier in your own tone', 'Turn sales notes into next month\'s order list'],
    trades: ['Turn job notes into a clear quote', 'Write the follow-up after a site visit', 'Plan the week\'s jobs by area'],
    consultant: ['Sum up a client call into actions', 'Draft a proposal from your notes', 'Turn a long report into a one-page brief'],
    restaurant: ['Rewrite the menu for the website', 'Answer reviews in your own voice', 'Build the staff rota from availability'],
  };
  const tt = $('[data-tt]');
  if (tt) {
    const panel = $('.tt__panel', tt);
    seg($('.seg', tt), k => panel.replaceChildren(...TRADES[k].map((text, i) => {
      const card = document.createElement('p');
      card.className = 'tt__card'; card.style.setProperty('--i', i); card.textContent = text;
      return card;
    })));
  }
}

/* 06 questions as a chat: click a question and the answer streams in */
{
  const QA = [
    { q: 'Do I need tech skills?', a: 'No. If you can write an email, you can do this.' },
    { q: 'Do I need to buy anything?', a: 'Usually not. Some things need a paid Claude or ChatGPT plan, and we check yours in the free session.' },
    { q: 'In person or on Zoom?', a: 'Both. In person across Raleigh, Durham, Cary and Chapel Hill, and on Zoom anywhere.' },
    { q: 'Which level am I?', a: 'The free session tells you. It takes 30 minutes, and you keep the one-page plan either way.' },
  ];
  const cq = $('[data-cq]');
  if (cq) {
    const thread = $('.cq__thread', cq);
    let run = 0;
    const wait = (ms, id) => new Promise((ok, stop) => setTimeout(() => (id === run ? ok() : stop()), ms));
    const make = (tag, cls, text) => { const el = document.createElement(tag); el.className = cls; if (text) el.textContent = text; return el; };
    const bottom = () => { thread.scrollTop = thread.scrollHeight; };
    $$('[data-cq-q]', cq).forEach(b => b.addEventListener('click', async () => {
      const id = ++run, qa = QA[Number(b.dataset.cqQ)];
      b.classList.add('is-used');
      $('.cq__hi', thread)?.remove();
      $$('.cl__spark', thread).forEach(s => s.remove());
      $$('[data-full]', thread).forEach(p => { p.textContent = p.dataset.full; delete p.dataset.full; });   // finish an answer that was still streaming
      const a = make('p', 'cl__serif'), spark = make('img', 'cl__spark');
      spark.src = 'assets/icons/claude.svg'; spark.alt = ''; a.dataset.full = qa.a;
      thread.append(make('p', 'cl__bubble', qa.q), a, spark); bottom();
      try {
        if (still) a.textContent = qa.a;
        else {
          spark.classList.add('is-busy'); await wait(450, id);
          for (const part of qa.a.split(/(\s+)/)) { a.textContent += part; bottom(); if (part.trim()) await wait(45, id); }
        }
        delete a.dataset.full; spark.classList.remove('is-busy');
      } catch { /* a newer question took over */ }
    }));
  }
}

/* 07 cards with a light that follows the pointer: every card is told where the pointer is, so the glow crosses the gaps */
$$('.spot').forEach(grid => grid.addEventListener('pointermove', e => $$('.spot__card', grid).forEach(card => {
  const r = card.getBoundingClientRect();
  card.style.setProperty('--mx', (e.clientX - r.left) + 'px'); card.style.setProperty('--my', (e.clientY - r.top) + 'px');
})));

/* 08 large words: the two rows drift in opposite directions and speed up with the scroll */
{
  const tk = $('[data-tk]');
  if (tk) {
    const rows = $$('.tk__row', tk);
    rows.forEach(r => { r.innerHTML += r.innerHTML; });   // two copies, so the row can loop without a gap
    let seen = false, t = 0, last = 0;
    const place = () => rows.forEach((r, i) => {
      const half = r.offsetWidth / 2, d = (t * 28 + scrollY * .4) % half;
      r.style.transform = `translateX(${i % 2 ? d - half : -d}px)`;
    });
    const frame = now => { if (!seen) return; t += (now - last) / 1000; last = now; place(); requestAnimationFrame(frame); };
    new IntersectionObserver(es => {
      const was = seen; seen = es[0].isIntersecting;
      if (seen && !was && !still) { last = performance.now(); requestAnimationFrame(frame); }
    }).observe(tk);
    place();
  }
}

/* 09 a statement that fills in word by word as it moves up the screen */
{
  const sr = $('[data-sr]');
  if (sr) {
    sr.innerHTML = sr.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' ');
    const words = $$('span', sr);
    const update = () => {
      const r = sr.getBoundingClientRect(), vh = innerHeight;
      const k = Math.min(1, Math.max(0, (vh * .82 - r.top) / (r.height + vh * .35)));
      const n = Math.round(k * words.length);
      words.forEach((w, i) => w.classList.toggle('is-on', i < n));
    };
    if (still) words.forEach(w => w.classList.add('is-on'));
    else { addEventListener('scroll', update, { passive: true }); addEventListener('resize', update); update(); }
  }
}

/* 10 panels that open on hover, focus or click */
$$('.xp').forEach(xp => {
  const panels = $$('.xp__p', xp);
  const open = p => panels.forEach(q => q.classList.toggle('is-on', q === p));
  const wide = matchMedia('(hover: hover) and (min-width: 900px)');
  panels.forEach(p => {
    p.addEventListener('mouseenter', () => { if (wide.matches) open(p); });
    p.addEventListener('focus', () => open(p));
    p.addEventListener('click', () => open(p));
  });
});

/* 11 comparison: the dots pop in, row by row, when the table scrolls into view */
$$('.cmp').forEach(table => {
  $$('tbody tr', table).forEach((tr, r) => $$('.cdot', tr).forEach((d, c) => { d.style.setProperty('--r', r); d.style.setProperty('--c', c); }));
  onView(table, () => table.classList.add('is-in'));
});

/* 12 facts that count to their number when they scroll into view */
$$('.facts').forEach(row => onView(row, () => $$('b[data-to]', row).forEach(b => {
  tween(Number(b.dataset.from || 0), Number(b.dataset.to), 1400, x => { b.textContent = Math.round(x); });
})));

/* 14 dots that react to the pointer: dots near it grow, turn blue and lean away; left alone, a slow point wanders */
{
  const df = $('[data-df]');
  if (df) {
    const canvas = $('canvas', df), ctx = canvas.getContext('2d');
    const GAP = 26, REACH = 150, BASE = [244, 244, 241], BLUE = [117, 144, 255];
    let w = 0, h = 0, pts = [], px = -999, py = -999, tx = -999, ty = -999, inside = false, seen = false;
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2), r = df.getBoundingClientRect();
      w = r.width; h = r.height; canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = [];
      for (let y = GAP / 2; y < h; y += GAP) for (let x = GAP / 2; x < w; x += GAP) pts.push([x, y]);
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const [x, y] of pts) {
        const dx = x - px, dy = y - py, d = Math.hypot(dx, dy);
        const k = Math.max(0, 1 - d / REACH), e = k * k * (3 - 2 * k), push = e * 10;
        const mix = i => Math.round(BASE[i] + (BLUE[i] - BASE[i]) * e);
        ctx.fillStyle = `rgba(${mix(0)}, ${mix(1)}, ${mix(2)}, ${.3 + e * .7})`;
        ctx.beginPath(); ctx.arc(x + (d ? dx / d * push : 0), y + (d ? dy / d * push : 0), 1.1 + e * 2.4, 0, 6.2832); ctx.fill();
      }
    };
    const frame = now => {
      if (!seen) return;
      if (!inside) { const t = now / 1000; tx = w / 2 + Math.cos(t * .5) * w * .36; ty = h / 2 + Math.sin(t * .8) * h * .3; }
      px += (tx - px) * .12; py += (ty - py) * .12;
      draw(); requestAnimationFrame(frame);
    };
    df.addEventListener('pointermove', e => { const r = df.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top; inside = true; });
    df.addEventListener('pointerleave', () => { inside = false; });
    addEventListener('resize', () => { size(); draw(); });
    size(); draw();
    if (!still) new IntersectionObserver(es => {
      const was = seen; seen = es[0].isIntersecting;
      if (seen && !was) requestAnimationFrame(frame);
    }).observe(df);
  }
}
