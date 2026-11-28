// Widgets used on the real pages: the prompt builder, the questions chat, the word ticker and the dot field.
// Each block runs one widget and does nothing if that widget is not on the page. With reduced motion, text appears
// at once and the moving widgets (words, dots) stand still.

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

/* prompt builder: switch parts of the prompt on and off, and the answer changes with it */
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

/* questions as a chat: click a question and the answer streams in */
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

/* large words: the two rows drift in opposite directions and speed up with the scroll */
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

/* dots that react to the pointer: dots near it grow, turn blue and lean away; left alone, a slow point wanders */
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
