// The hands-on parts of Training and Enablement. Each one does nothing if its markup is missing.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const swap = (el) => { el.classList.remove('is-swap'); void el.offsetWidth; el.classList.add('is-swap'); };

  /* Training: add up the visitor's own hours. A year is 50 working weeks, a day is 8 hours (the page says so). */
  const wk = document.querySelector('.wk');
  if (wk) {
    const rows = [...wk.querySelectorAll('[data-hours]')], big = wk.querySelector('.wk__n'), say = wk.querySelector('.wk__say');
    let shown = 0, raf = 0;
    const sum = (animate) => {
      const total = rows.reduce((t, r) => t + +r.dataset.hours, 0);
      const days = Math.round(total * 50 / 8);
      say.textContent = total ? `${total === 1 ? 'hour' : 'hours'} a week on the small stuff. That’s about ${days} working ${days === 1 ? 'day' : 'days'} a year.` : 'hours on the small stuff? Come and teach me.';
      cancelAnimationFrame(raf);
      if (!animate || reduce) { shown = total; big.textContent = total; return; }
      const from = shown, t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, Math.max(0, (now - t0) / 350));
        shown = k === 1 ? total : Math.round((from + (total - from) * k) * 2) / 2;
        big.textContent = shown;
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    rows.forEach((r) => {
      const [less, more] = r.querySelectorAll('button'), out = r.querySelector('output');
      const show = () => { out.textContent = `${+r.dataset.hours} h`; less.disabled = +r.dataset.hours <= 0; more.disabled = +r.dataset.hours >= 20; };
      const add = (n) => { r.dataset.hours = Math.min(20, Math.max(0, +r.dataset.hours + n)); show(); sum(true); };
      less.addEventListener('click', () => add(-.5)); more.addEventListener('click', () => add(.5)); show();
    });
    sum(false);
  }

  /* Enablement: pick a problem, see how the chat would go */
  const chats = [...document.querySelectorAll('[data-chat]')], asks = [...document.querySelectorAll('[data-chat-pick]')];
  asks.forEach((b) => b.addEventListener('click', () => {
    asks.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    chats.forEach((c) => { const on = c.dataset.chat === b.dataset.chatPick; c.hidden = !on; if (on) swap(c); });
  }));

  /* Enablement: tap a blue word to change it; the link carries the finished sentence into the booking form */
  const idea = document.querySelector('.idea');
  if (idea) {
    const words = [...idea.querySelectorAll('[data-words]')];
    const list = (b) => b.dataset.words.split('|');
    const set = (b, i) => { b.textContent = list(b)[i]; };
    const at = (b) => list(b).indexOf(b.textContent);
    words.forEach((b) => b.addEventListener('click', () => { set(b, (at(b) + 1) % list(b).length); swap(b); }));
    idea.querySelector('[data-shuffle]').addEventListener('click', () => words.forEach((b) => {
      const n = list(b).length; set(b, (at(b) + 1 + Math.floor(Math.random() * (n - 1))) % n); swap(b);
    }));
    idea.querySelector('[data-use]').addEventListener('click', () => {
      const f = document.getElementById('f-help');
      if (f) { f.value = idea.querySelector('.idea__line').textContent.replace(/\s+/g, ' ').trim(); f.dispatchEvent(new Event('input', { bubbles: true })); }
    });
  }
})();
