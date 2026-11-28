// Starter card: one plain question at a time. Picking a choice moves straight on; after the last question the best
// result shows as a short list. Each card reads its own JSON, so the same card suggests guides on Resources and a
// level on Training.
// JSON: { "title": "Not sure where to start?",
//         "questions": [{ "q": "How often do you use AI?", "options": [{ "label": "…", "add": { "resultKey": 2 } }] }],
//         "results": { "resultKey": { "label": "…", "title": "…", "text": "…",
//                       "links": [{ "href": "…", "title": "…", "note": "Video" }],   (pages to read)
//                       "try": ["…"],                                              (or things to try first)
//                       "cta": { "href": "…", "label": "…" },                      (optional button)
//                       "pick": ".css-selector",                                   (optional: highlight on the page)
//                       "filter": "topic" } } }                                    (optional: Resources shows that topic and
//                                                                                   the links in its guide grid instead)
// Every choice adds points to results; the result with the most points shows (on a tie, the first listed).
(() => {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  document.querySelectorAll('[data-starter]').forEach((card) => {
    let d;
    try { d = JSON.parse(card.querySelector('script[type="application/json"]').textContent); } catch (e) { console.warn('starter: bad JSON', e); return; }
    const view = card.querySelector('.st-card__view');
    const picked = d.questions.map(() => null);
    let step = 0;   // the question showing; questions.length means the result

    function draw(focus) {
      document.querySelectorAll('.is-pick').forEach((el) => el.classList.remove('is-pick'));
      const total = d.questions.length;
      if (step < total) {
        const q = d.questions[step];
        view.innerHTML = `<div class="st-card__top"><p class="st-card__h">${esc(d.title || 'Not sure where to start?')}</p><span class="st-card__step">${step + 1} of ${total}</span></div>
          <div class="st-card__body"><p class="st-card__q" id="${card.id}-q">${esc(q.q)}</p>
          <div class="st-card__opts" role="group" aria-labelledby="${card.id}-q"></div>
          ${step > 0 ? '<button type="button" class="st-card__back">← Back</button>' : ''}</div>`;
        const opts = view.querySelector('.st-card__opts');
        q.options.forEach((o, j) => {
          const b = document.createElement('button');
          b.type = 'button'; b.textContent = cap(o.label); b.setAttribute('aria-pressed', String(picked[step] === j));
          b.addEventListener('click', () => { picked[step] = j; step++; draw(true); });
          opts.append(b);
        });
        view.querySelector('.st-card__back')?.addEventListener('click', () => { step--; draw(true); });
        if (focus) opts.querySelector('button').focus({ preventScroll: true });
        return;
      }
      const score = {};
      picked.forEach((j, i) => Object.entries(d.questions[i].options[j].add || {}).forEach(([k, v]) => { score[k] = (score[k] || 0) + v; }));
      const keys = Object.keys(d.results);
      const r = d.results[keys.reduce((a, k) => ((score[k] || 0) > (score[a] || 0) ? k : a), keys[0])];
      const ev = (detail) => document.dispatchEvent(new CustomEvent('starter:result', { detail }));
      if (r.filter) {
        ev({ topic: r.filter, slugs: (r.links || []).map((l) => l.href.replace(/^.*\//, '').replace(/\.html$/, '')) });
        view.innerHTML = `<div class="st-card__body">
          ${r.label ? `<p class="st-card__label">${esc(r.label)}</p>` : ''}
          <h3 class="st-card__title">${esc(r.title)}</h3>
          ${r.text ? `<p class="st-card__text">${esc(r.text)}</p>` : ''}
          <div class="st-card__row"><a class="btn btn--primary btn--sm" href="#resources">See your guides</a><button type="button" data-st-reset>Start over</button></div></div>`;
        view.querySelector('[data-st-reset]').addEventListener('click', () => { picked.fill(null); step = 0; ev(null); draw(true); });
        if (focus) view.querySelector('a, button').focus({ preventScroll: true });
        return;
      }
      const rows = r.links ? r.links.map((l) => `<li><a href="${esc(l.href)}"><span>${esc(l.title)}</span>${l.note ? `<small>${esc(l.note)}</small>` : ''}</a></li>`)
        : (r.try || []).map((t) => `<li><span>${esc(t)}</span></li>`);
      view.innerHTML = `<div class="st-card__body">
        ${r.label ? `<p class="st-card__label">${esc(r.label)}</p>` : ''}
        <h3 class="st-card__title">${esc(r.title)}</h3>
        ${r.text ? `<p class="st-card__text">${esc(r.text)}</p>` : ''}
        ${rows.length ? `<ul class="st-card__list">${rows.join('')}</ul>` : ''}
        <div class="st-card__row">${r.cta ? `<a class="btn btn--primary btn--sm" href="${esc(r.cta.href)}">${esc(r.cta.label)}</a>` : ''}<button type="button" data-st-reset>Start over</button></div></div>`;
      view.querySelector('[data-st-reset]').addEventListener('click', () => { picked.fill(null); step = 0; draw(true); });
      if (r.pick) document.querySelectorAll(r.pick).forEach((el) => el.classList.add('is-pick'));
      if (focus) view.querySelector('a, button').focus({ preventScroll: true });
    }
    if (!card.id) card.id = 'st-' + Math.random().toString(36).slice(2, 7);
    draw(false);
  });
})();
