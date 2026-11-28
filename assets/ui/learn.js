// Interactive pieces used inside blog posts. Each block runs one piece and does nothing if it is not on the page.

/* next-word picker: the reader picks each next word (or lets it pick by chance) and sees how likely each one was.
   The numbers are made up to show the idea; they are not from a real model. */
document.querySelectorAll('[data-nextword]').forEach((root) => {
  const start = 'Thanks for your order! It will ship within two business';
  const first = [['days', 86], ['weeks', 8], ['hours', 4], ['months', 2]];
  const second = {
    days: [['and', 47], ['from', 31], ['of', 14], ['via', 8]],
    weeks: [['and', 44], ['from', 33], ['of', 15], ['via', 8]],
    hours: [['of', 52], ['and', 29], ['from', 12], ['via', 7]],
    months: [['and', 38], ['from', 35], ['of', 19], ['via', 8]],
  };
  const endings = {
    and: 'you’ll get a tracking number by email.',
    from: 'the day you placed it.',
    of: 'your payment clearing.',
    via: 'USPS Priority Mail.',
  };

  const text = root.querySelector('.nw__text');
  const opts = root.querySelector('.nw__opts');
  const done = root.querySelector('.nw__done');
  const auto = root.querySelector('[data-nw-auto]');
  let picks = [];

  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const choices = () => (picks.length === 0 ? first : picks.length === 1 ? second[picks[0][0]] : null);

  function render() {
    const words = picks.map(([w, p]) => ` <mark class="${p < 10 ? 'is-rare' : ''}">${esc(w)}</mark>`).join('');
    const end = picks.length === 2 ? ` ${esc(endings[picks[1][0]])}` : '<span class="nw__caret" aria-hidden="true"></span>';
    text.innerHTML = esc(start) + words + end;

    const list = choices();
    opts.innerHTML = '';
    if (list) {
      list.forEach(([w, p]) => {
        const li = document.createElement('li');
        li.innerHTML = `<button type="button" style="--pct:${p}%"><span>${esc(w)}</span><b>${p}%</b></button>`;
        li.firstChild.addEventListener('click', () => pick([w, p]));
        opts.append(li);
      });
    }
    auto.textContent = list ? 'Pick for me' : 'Start over';

    if (!list) {
      const rare = picks.filter(([, p]) => p < 10);
      done.textContent = rare.length
        ? `You picked ${rare.map(([w, p]) => `“${w}” (${p}%)`).join(' and ')}. The sentence still reads smoothly, but it may not be true for your shop. That is a small version of how AI ends up sounding sure about something wrong.`
        : 'Every word was the model’s best guess given the words before it. That is all it does, one piece at a time, very fast.';
      done.hidden = false;
    } else {
      done.hidden = true;
    }
  }

  function pick(choice) {
    picks.push(choice);
    render();
    const next = opts.querySelector('button');
    (next || auto).focus({ preventScroll: true });
  }

  // a weighted random pick, like a model does when it is allowed some variety
  auto.addEventListener('click', () => {
    const list = choices();
    if (!list) { picks = []; render(); return; }
    let r = Math.random() * 100;
    pick(list.find(([, p]) => (r -= p) < 0) || list[0]);
  });

  render();
});

// The pieces below read their content from a <script type="application/json"> inside the block, so any post can reuse
// them with its own examples. data(root) returns that object, or {} when there is none.
const data = (root) => {
  const el = root.querySelector('script[type="application/json"]');
  try { return el ? JSON.parse(el.textContent) : {}; } catch (e) { console.warn('learn.js: bad JSON in', root, e); return {}; }
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const copyText = async (text, btn) => {
  try { await navigator.clipboard.writeText(text); } catch (e) {
    const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove();
  }
  const was = btn.textContent; btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = was; }, 1600);
};

/* check-it sorter: mark each line with one of two labels, then show the answers and why.
   JSON: { "labels": ["Fine", "Check it"], "lines": [["text", true if the second label is right, "why"]], "summary": "…{right}…{total}…" } */
document.querySelectorAll('[data-checkit]').forEach((root) => {
  const d = data(root);
  const labels = d.labels || ['Fine', 'Check it'];
  const lines = d.lines || [];
  const list = root.querySelector('.ck__list');
  const score = root.querySelector('.ck__score');
  const show = root.querySelector('[data-ck-show]');
  const marks = new Array(lines.length).fill(null);
  let shown = false;

  lines.forEach(([text], i) => {
    const li = document.createElement('li');
    li.className = 'ck__item';
    li.innerHTML = `<q></q><div class="ck__btns" role="group" aria-label="Line ${i + 1}">
      <button type="button" aria-pressed="false" data-v="0">${esc(labels[0])}</button>
      <button type="button" aria-pressed="false" data-v="1">${esc(labels[1])}</button></div><p class="ck__why" hidden></p>`;
    li.querySelector('q').textContent = text;
    li.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      if (shown) return;
      marks[i] = b.dataset.v === '1';
      li.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }));
    list.append(li);
  });

  show.addEventListener('click', () => {
    shown = !shown;
    const right = marks.filter((m, i) => m === lines[i][1]).length;
    [...list.children].forEach((li, i) => {
      const [, second, why] = lines[i];
      const p = li.querySelector('.ck__why');
      li.classList.toggle('is-right', shown && marks[i] === second);
      li.classList.toggle('is-wrong', shown && marks[i] !== null && marks[i] !== second);
      p.innerHTML = `<b>${esc(labels[second ? 1 : 0])}.</b> ${esc(why)}`;
      p.hidden = !shown;
      if (!shown) { marks[i] = null; li.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', 'false')); }
    });
    score.textContent = (d.summary || 'You got {right} of {total}.').replace('{right}', right).replace('{total}', lines.length);
    score.hidden = !shown;
    show.textContent = shown ? 'Try again' : 'Show answers';
  });
});

/* token splitter: type anything and see it cut into token-sized pieces, with a count and how much of a context window
   it would fill. The split is an approximation of how real tokenizers work, not an exact count. */
document.querySelectorAll('[data-tokens]').forEach((root) => {
  const input = root.querySelector('textarea');
  const out = root.querySelector('.tk__out');
  const stats = root.querySelector('.tk__stats');
  const windowSize = Number(root.dataset.window) || 200000;
  const common = new Set('the a an and or but of to in on at for with is are was were be it this that you your we our i my me he she they them his her its as by from not no yes can will would do does did have has had so if then than there their what when where who how why all any some more most very just about into out up down over also only new one two three'.split(' '));

  // whole common words are one piece; longer words split into chunks of 3 to 5 letters; spaces stick to the next word
  function split(text) {
    const parts = text.match(/\s*[A-Za-z’']+|\s*\d{1,3}|\s*[^\sA-Za-z\d]|\s+/g) || [];
    const out = [];
    parts.forEach((p) => {
      const lead = p.match(/^\s*/)[0];
      const word = p.slice(lead.length);
      if (!/^[A-Za-z’']+$/.test(word) || word.length <= 6 || common.has(word.toLowerCase())) { out.push(p); return; }
      let rest = word; let first = true;
      while (rest.length) {
        const n = rest.length <= 6 ? rest.length : (rest.length % 4 === 1 ? 3 : 4);
        out.push((first ? lead : '') + rest.slice(0, n)); rest = rest.slice(n); first = false;
      }
    });
    return out;
  }
  function render() {
    const toks = split(input.value);
    out.innerHTML = toks.map((t, i) => `<span class="tk__t tk__t--${i % 5}">${esc(t).replace(/ /g, '&nbsp;').replace(/\n/g, '↵<br>')}</span>`).join('');
    const words = (input.value.match(/\S+/g) || []).length;
    const pct = (toks.length / windowSize) * 100;
    stats.innerHTML = `<span><b>${toks.length}</b> tokens</span><span><b>${words}</b> words</span><span><b>${pct < 0.01 && toks.length ? '&lt;0.01' : pct.toFixed(2)}%</b> of a ${windowSize.toLocaleString()}-token context window</span>`;
  }
  input.addEventListener('input', render);
  render();
});

/* before / after: tabs that swap between versions of a prompt and the answer it gets.
   JSON: { "tabs": [{ "label": "Vague", "prompt": "…", "answer": "…", "note": "optional" }] } */
document.querySelectorAll('[data-compare]').forEach((root) => {
  const tabs = data(root).tabs || [];
  const bar = root.querySelector('.cp__tabs');
  const body = root.querySelector('.cp__body');
  function show(i) {
    [...bar.children].forEach((b, j) => b.setAttribute('aria-selected', String(i === j)));
    const t = tabs[i];
    body.innerHTML = `<div class="cp__pane"><small>Prompt</small><p class="cp__prompt"></p></div>
      <div class="cp__pane cp__pane--ans"><small>What comes back</small><p class="cp__ans"></p></div>${t.note ? '<p class="cp__note"></p>' : ''}`;
    body.querySelector('.cp__prompt').textContent = t.prompt;
    body.querySelector('.cp__ans').textContent = t.answer;
    if (t.note) body.querySelector('.cp__note').textContent = t.note;
  }
  tabs.forEach((t, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = t.label;
    b.addEventListener('click', () => show(i));
    bar.append(b);
  });
  if (tabs.length) show(0);
});

/* fill-in prompt: fill the blanks and the prompt updates live, ready to copy.
   JSON: { "fields": [{ "id": "beds", "label": "Bedrooms", "placeholder": "3", "long": false }], "template": "… {beds} …" } */
document.querySelectorAll('[data-fill]').forEach((root) => {
  const d = data(root);
  const form = root.querySelector('.fl__fields');
  const out = root.querySelector('.fl__out');
  const copy = root.querySelector('[data-fl-copy]');
  (d.fields || []).forEach((f) => {
    const label = document.createElement('label');
    label.className = 'fl__field' + (f.long ? ' fl__field--long' : '');
    label.innerHTML = `<span>${esc(f.label)}</span>${f.long ? '<textarea rows="3"></textarea>' : '<input type="text">'}`;
    const el = label.querySelector('input, textarea');
    el.name = f.id; el.placeholder = f.placeholder || ''; el.value = f.value || '';
    form.append(label);
  });
  function text() {
    return (d.template || '').replace(/\{(\w+)\}/g, (m, id) => {
      const el = form.elements[id];
      return el && el.value.trim() ? el.value.trim() : `[${(d.fields.find((f) => f.id === id) || {}).label || id}]`;
    });
  }
  function render() {
    out.innerHTML = esc(d.template || '').replace(/\{(\w+)\}/g, (m, id) => {
      const el = form.elements[id];
      const f = (d.fields || []).find((x) => x.id === id) || {};
      return el && el.value.trim() ? `<mark>${esc(el.value.trim())}</mark>` : `<mark class="is-empty">[${esc(f.label || id)}]</mark>`;
    });
  }
  form.addEventListener('input', render);
  copy.addEventListener('click', () => copyText(text(), copy));
  render();
});

/* step-through: a row of numbered steps; Next and Back move through them and explain each one.
   JSON: { "steps": [{ "title": "…", "text": "…" }] } */
document.querySelectorAll('[data-steps]').forEach((root) => {
  const steps = data(root).steps || [];
  const rail = root.querySelector('.st__rail');
  const panel = root.querySelector('.st__panel');
  const back = root.querySelector('[data-st-back]');
  const next = root.querySelector('[data-st-next]');
  let at = 0;
  steps.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'st__node';
    b.innerHTML = `<i>${i + 1}</i><span>${esc(s.title)}</span>`;
    b.addEventListener('click', () => go(i));
    rail.append(b);
  });
  function go(i) {
    at = Math.max(0, Math.min(steps.length - 1, i));
    [...rail.children].forEach((b, j) => { b.classList.toggle('is-on', j === at); b.classList.toggle('is-done', j < at); b.setAttribute('aria-current', j === at ? 'step' : 'false'); });
    panel.innerHTML = `<h4>${at + 1}. ${esc(steps[at].title)}</h4><p>${esc(steps[at].text)}</p>`;
    back.disabled = at === 0;
    next.textContent = at === steps.length - 1 ? 'Start over' : 'Next step';
  }
  back.addEventListener('click', () => go(at - 1));
  next.addEventListener('click', () => go(at === steps.length - 1 ? 0 : at + 1));
  if (steps.length) go(0);
});

/* picker: a few multiple-choice questions; each answer adds points to the results, and the top one is shown.
   JSON: { "questions": [{ "q": "…", "options": [{ "label": "…", "add": { "resultKey": 2 } }] }],
           "results": { "resultKey": { "title": "…", "text": "…" } } } */
document.querySelectorAll('[data-picker]').forEach((root) => {
  const d = data(root);
  const qs = root.querySelector('.pk__qs');
  const res = root.querySelector('.pk__result');
  const picked = new Array((d.questions || []).length).fill(null);
  (d.questions || []).forEach((q, i) => {
    const fs = document.createElement('fieldset');
    fs.className = 'pk__q';
    fs.innerHTML = `<legend>${esc(q.q)}</legend><div class="pk__opts"></div>`;
    q.options.forEach((o, j) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = o.label; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        picked[i] = j;
        fs.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        render();
      });
      fs.querySelector('.pk__opts').append(b);
    });
    qs.append(fs);
  });
  function render() {
    if (picked.some((p) => p === null)) { res.hidden = true; return; }
    const score = {};
    picked.forEach((j, i) => Object.entries(d.questions[i].options[j].add || {}).forEach(([k, v]) => { score[k] = (score[k] || 0) + v; }));
    const best = Object.keys(d.results).sort((a, b) => (score[b] || 0) - (score[a] || 0))[0];
    res.innerHTML = `<small>Our pick for you</small><h4>${esc(d.results[best].title)}</h4><p>${esc(d.results[best].text)}</p>`;
    res.hidden = false;
  }
});

/* phrase scanner: paste text and risky or tired phrases are highlighted, each with the reason.
   JSON: { "sample": "…", "rules": [{ "match": ["phrase", "other phrase"], "why": "…", "level": "warn" or "tip" }] } */
document.querySelectorAll('[data-scan]').forEach((root) => {
  const d = data(root);
  const input = root.querySelector('textarea');
  const out = root.querySelector('.sc__out');
  const list = root.querySelector('.sc__list');
  const rules = (d.rules || []).map((r) => ({ ...r, re: new RegExp(`\\b(${r.match.map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'gi') }));
  if (!input.value && d.sample) input.value = d.sample;
  function render() {
    const text = input.value;
    const hits = [];
    rules.forEach((r, ri) => { for (const m of text.matchAll(r.re)) hits.push({ start: m.index, end: m.index + m[0].length, ri, word: m[0] }); });
    hits.sort((a, b) => a.start - b.start);
    let html = ''; let pos = 0; const used = [];
    hits.forEach((h) => {
      if (h.start < pos) return;
      html += esc(text.slice(pos, h.start)) + `<mark class="sc__hit sc__hit--${rules[h.ri].level || 'warn'}">${esc(h.word)}</mark>`;
      pos = h.end; used.push(h);
    });
    out.innerHTML = (html + esc(text.slice(pos))).replace(/\n/g, '<br>') || '<span class="sc__empty">Paste text above to check it.</span>';
    const seen = new Map();
    used.forEach((h) => { const k = h.word.toLowerCase(); if (!seen.has(k)) seen.set(k, h); });
    list.innerHTML = seen.size
      ? [...seen.values()].map((h) => `<li class="sc__item sc__item--${rules[h.ri].level || 'warn'}"><b>“${esc(h.word)}”</b> ${esc(rules[h.ri].why)}</li>`).join('')
      : `<li class="sc__item sc__item--ok">${esc(d.clean || 'Nothing flagged. Still read it once yourself.')}</li>`;
  }
  input.addEventListener('input', render);
  render();
});

/* video slot: shows a placeholder until a YouTube id is set in data-video, then loads the player only when clicked */
document.querySelectorAll('.vid').forEach((root) => {
  const id = (root.dataset.video || '').trim();
  if (!id) return;
  root.classList.add('is-ready');
  const btn = root.querySelector('.vid__frame');
  btn.style.backgroundImage = `url(https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg)`;
  btn.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
    f.title = root.querySelector('.vid__title')?.textContent || 'Video';
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    f.allowFullscreen = true;
    btn.replaceWith(f);
  }, { once: true });
});

/* a Copy button on every prompt block in a post */
document.querySelectorAll('.post pre').forEach((pre) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'pre-copy'; b.textContent = 'Copy';
  b.addEventListener('click', () => {
    const c = pre.cloneNode(true); c.querySelector('.pre-copy').remove();
    copyText(c.textContent.trim(), b);
  });
  pre.append(b);
});
