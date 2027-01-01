// Enablement: small working apps, eight in the stage (APPS) and six in the gallery (LIVE). Each entry has its blurb, its markup, and run(root), which wires it up.
// Nothing is saved or sent: every app starts fresh when the page loads.
(() => {
  const stage = document.querySelector('.ma-stage'), picks = [...document.querySelectorAll('[data-ma-pick]')], about = document.querySelector('.ma-about');
  if (!stage || !about) return;
  const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  // redraw a list without losing the keyboard's place
  const redraw = (box, html) => {
    const all = [...box.querySelectorAll('button')], at = all.indexOf(document.activeElement);
    box.innerHTML = html;
    if (at > -1) box.querySelectorAll('button')[at]?.focus({ preventScroll: true });
  };
  const press = (b, on) => b.setAttribute('aria-pressed', String(on));
  const pot = '<path d="M30 72h40l-5 24H35z" fill="#c96f43"/><path d="M27 68h46v8H27z" fill="#b65d33"/>';
  const PLANTS = {
    Tomato: ['<path d="M50 72V18M50 52 32 38M50 44l18-14" stroke="#3f8a55" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="36" cy="28" rx="14" ry="8" fill="#5aa96f" transform="rotate(35 36 28)"/><ellipse cx="64" cy="20" rx="14" ry="8" fill="#4b9b61" transform="rotate(-35 64 20)"/><circle cx="31" cy="46" r="8" fill="#e2483a"/><circle cx="70" cy="38" r="8" fill="#e2483a"/><circle cx="51" cy="14" r="7" fill="#f07a4b"/>', 'Water the soil, not the leaves. Wet leaves get sick.', 'Fine for two days'],
    Basil: ['<path d="M50 72V26" stroke="#3f8a55" stroke-width="4" stroke-linecap="round"/><g fill="#57b06f"><ellipse cx="36" cy="52" rx="15" ry="9" transform="rotate(20 36 52)"/><ellipse cx="64" cy="52" rx="15" ry="9" transform="rotate(-20 64 52)"/></g><g fill="#3f9a5a"><ellipse cx="38" cy="34" rx="14" ry="9" transform="rotate(28 38 34)"/><ellipse cx="62" cy="34" rx="14" ry="9" transform="rotate(-28 62 34)"/><ellipse cx="50" cy="20" rx="9" ry="13"/></g>', 'Pinch off the flowers and it keeps making leaves.', 'Fine until tomorrow'],
    Fern: ['<g fill="none" stroke="#3f9a5a" stroke-width="7" stroke-linecap="round"><path d="M50 72C48 40 34 28 16 34"/><path d="M50 72c2-32 16-44 34-38"/><path d="M50 72C46 44 40 24 30 14"/><path d="M50 72c4-28 10-48 20-58"/><path d="M50 72V10"/></g>', 'It likes shade. That sunny window is too much.', 'Fine for three days'],
    Aloe: ['<g fill="#6fb59a"><path d="M50 74C38 58 24 46 18 28c16 8 28 24 32 46z"/><path d="M50 74c12-16 26-28 32-46-16 8-28 24-32 46z"/></g><path d="M50 74C38 50 40 28 50 8c10 20 12 42 0 66z" fill="#4f9c80"/>', 'Leave the aloe alone. Too much water is what kills it.', 'Skip it this week'],
  };
  const APPS = {
    garden: { tint: 'l2', name: 'Garden helper', text: 'It knows what you planted, tells you what’s thirsty, and stops you drowning the aloe.',
      html: `<div><h4>My garden</h4><p class="ma__sub"></p></div><div class="ma-pots">${Object.entries(PLANTS).map(([n, p]) => `<button type="button" data-p="${n}"><svg viewBox="0 0 100 100" aria-hidden="true"><g class="leaf">${p[0]}</g>${pot}</svg><b>${n}</b><small></small></button>`).join('')}</div><p class="ma__say" role="status">Tap a droopy plant to water it.</p><button class="ma__go" type="button"></button>`,
      run(r) {
        const dry = new Set(['Tomato', 'Basil', 'Fern']), say = r.querySelector('.ma__say'), go = r.querySelector('.ma__go');
        const paint = () => {
          r.querySelectorAll('[data-p]').forEach((b) => { const n = b.dataset.p; b.classList.toggle('is-dry', dry.has(n)); b.querySelector('small').textContent = dry.has(n) ? 'Thirsty' : PLANTS[n][2]; });
          r.querySelector('.ma__sub').textContent = dry.size ? `${dry.size} thirsty today` : 'Everyone’s happy';
          go.textContent = dry.size ? 'It rained' : 'Skip ahead three days';
        };
        r.addEventListener('click', (e) => {
          const b = e.target.closest('[data-p]');
          if (b) { dry.delete(b.dataset.p); say.textContent = PLANTS[b.dataset.p][1]; }
          else if (e.target === go) {
            if (dry.size) { dry.delete('Tomato'); dry.delete('Basil'); say.textContent = dry.size ? 'Outside is done. The fern lives indoors, so it still needs you.' : 'The rain got the rest. Day off.'; }
            else { ['Tomato', 'Basil', 'Fern'].forEach((n) => dry.add(n)); say.textContent = 'Three hot days later. The aloe is still fine.'; }
          } else return;
          paint();
        });
        paint();
      } },
    todo: { tint: 'start', name: 'Family to-do', text: 'One list for the whole house. Tick things off, add your own, or tap a letter to hand a job to someone else.',
      html: `<div><h4>Our house</h4><p class="ma__sub" role="status"></p></div><div class="ma__bar"><i></i></div><div class="ma__chips" role="group" aria-label="Show jobs for"></div><ul class="ma__list ma-scroll" data-lenis-prevent></ul><form class="ma-add"><input type="text" maxlength="40" aria-label="Add a job" placeholder="Add a job" autocomplete="off"><button class="ma__go" type="submit">Add</button></form>`,
      run(r) {
        const WHO = [['Mom', '#c2551f'], ['Dad', '#1d7a5f'], ['Leo', '#2f52e0'], ['Ava', '#6a43d6']];
        const jobs = [['Take the bins out', 2, 1], ['Feed the cat', 3, 0], ['Sign the school form', 0, 0], ['Fix the gate', 1, 0], ['Unload the dishwasher', 2, 0]].map(([t, w, d]) => ({ t, w, d: !!d }));
        let who = -1;
        const list = r.querySelector('.ma__list'), chips = r.querySelector('.ma__chips'), form = r.querySelector('form'), input = r.querySelector('input');
        const paint = () => {
          const n = jobs.filter((j) => j.d).length;
          r.querySelector('.ma__sub').textContent = n === jobs.length ? 'All done. Go sit down.' : `${n} of ${jobs.length} done`;
          r.querySelector('.ma__bar i').style.setProperty('--w', `${n / jobs.length * 100}%`);
          redraw(chips, ['All', ...WHO.map((w) => w[0])].map((n, i) => `<button type="button" data-w="${i - 1}" aria-pressed="${who === i - 1}">${n}</button>`).join(''));
          redraw(list, jobs.map((j, i) => who > -1 && j.w !== who ? '' : `<li><button class="ma__tick" type="button" data-i="${i}" aria-pressed="${j.d}">${esc(j.t)}</button><button class="ma-who" type="button" data-h="${i}" style="--c:${WHO[j.w][1]}" aria-label="${WHO[j.w][0]}’s job. Hand it to someone else">${WHO[j.w][0][0]}</button></li>`).join('') || '<li>Nothing left. Lucky.</li>');
        };
        r.addEventListener('click', (e) => {
          const d = e.target.closest('button')?.dataset;
          if (!d) return;
          if (d.w) who = +d.w; else if (d.i) jobs[d.i].d = !jobs[d.i].d; else if (d.h) jobs[d.h].w = (jobs[d.h].w + 1) % WHO.length; else return;
          paint();
        });
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const t = input.value.trim(); if (!t) return input.focus();
          jobs.unshift({ t, w: Math.max(who, 0), d: false }); input.value = ''; paint(); list.scrollTop = 0;
        });
        paint();
      } },
    dinner: { tint: 'l3', name: 'What’s for dinner', text: 'Tap what’s in the fridge and it tells you what you can make, using only meals your family will eat.',
      html: `<div><h4>What’s for dinner?</h4><p class="ma__sub">Tap what you’ve got</p></div><div class="ma__chips"></div><p class="ma__big" role="status"></p><ul class="ma__list"></ul>`,
      run(r) {
        const FOOD = ['eggs', 'chicken', 'rice', 'pasta', 'cheese', 'tomatoes', 'spinach', 'beans', 'tortillas'], have = new Set(['eggs', 'rice', 'cheese']);
        const MEALS = [['Fried rice', 'eggs rice spinach'], ['Chicken tacos', 'tortillas chicken cheese'], ['Tomato pasta', 'pasta tomatoes cheese'], ['Burrito bowls', 'rice beans tomatoes'], ['Omelets', 'eggs cheese spinach'], ['Quesadillas', 'tortillas cheese beans'], ['Chicken and rice', 'chicken rice spinach']].map(([n, f]) => [n, f.split(' ')]);
        const chips = r.querySelector('.ma__chips');
        const paint = () => {
          redraw(chips, FOOD.map((f) => `<button type="button" data-f="${f}" aria-pressed="${have.has(f)}">${f}</button>`).join(''));
          const m = MEALS.map(([n, f]) => ({ n, miss: f.filter((x) => !have.has(x)) })).sort((a, b) => a.miss.length - b.miss.length), ok = m.filter((x) => !x.miss.length).length;
          r.querySelector('.ma__big').textContent = ok ? (ok === 1 ? `Tonight: ${m[0].n.toLowerCase()}` : `You can make ${ok} things`) : have.size ? 'So close' : 'Takeout it is';
          r.querySelector('.ma__list').innerHTML = have.size ? m.slice(0, 3).map((x) => `<li class="${x.miss.length ? '' : 'yes'}"><span>${x.n}</span><em>${x.miss.length ? `Needs ${x.miss.join(', ')}` : 'Got it all'}</em></li>`).join('') : '';
        };
        chips.addEventListener('click', (e) => { const f = e.target.dataset.f; if (!f) return; have.has(f) ? have.delete(f) : have.add(f); paint(); });
        paint();
      } },
    dog: { tint: 'tasks', name: 'Who fed the dog?', text: 'One button on everybody’s phone. No more second dinners, however sad the face.',
      html: `<div><h4>Biscuit</h4><p class="ma__sub">Good boy, bad liar</p></div><svg class="ma-dog" viewBox="0 0 176 160" aria-hidden="true"><ellipse cx="88" cy="84" rx="56" ry="58" fill="#e0a868"/><ellipse cx="88" cy="108" rx="31" ry="27" fill="#fbeedd"/><path class="ear" style="--r:14deg" d="M42 34C16 36 10 78 22 100c16 2 26-30 30-54z" fill="#9b6233"/><path class="ear" style="--r:-14deg" d="M134 34c26 2 32 44 20 66-16 2-26-30-30-54z" fill="#9b6233"/><circle cx="66" cy="76" r="7" fill="#12162b"/><circle cx="110" cy="76" r="7" fill="#12162b"/><ellipse cx="88" cy="97" rx="11" ry="8" fill="#12162b"/><path class="tongue" d="M80 118h16v10a8 8 0 0 1-16 0z" fill="#ef7d86"/><path class="smile" d="M70 112c6 9 30 9 36 0" fill="none" stroke="#12162b" stroke-width="4" stroke-linecap="round"/><path class="flat" d="M74 122c8-7 20-7 28 0" fill="none" stroke="#12162b" stroke-width="4" stroke-linecap="round"/></svg><p class="ma__big" role="status" style="text-align:center;min-height:62px">Nobody’s fed him dinner yet</p><div class="ma__two"><button class="ma__go" type="button" data-d="Dinner">I fed him</button><button class="ma__go" type="button" data-d="Walk">I walked him</button></div><ul class="ma__list"></ul>`,
      run(r) {
        const log = [['Breakfast', 'Dad, 7:10 am'], ['Walk', 'Ava, 8:00 am']], big = r.querySelector('.ma__big');
        let fed = false;
        const paint = () => { r.querySelector('.ma__list').innerHTML = log.slice(-3).reverse().map(([a, b]) => `<li><span>${a}</span><em>${b}</em></li>`).join(''); };
        r.addEventListener('click', (e) => {
          const d = e.target.dataset.d; if (!d) return;
          if (d === 'Dinner' && fed) { big.textContent = 'He’s had dinner. Don’t fall for it.'; return; }
          if (d === 'Dinner') { fed = true; r.classList.add('is-happy'); big.textContent = 'Fed. Everyone can see it now.'; }
          else big.textContent = fed ? 'Fed and walked. Great day.' : 'Nice walk. Now he’s really hungry.';
          log.push([d, 'You, just now']); paint();
        });
        paint();
      } },
    morning: { tint: 'listings', name: 'Out the door', text: 'A morning routine a six-year-old can run. Every job lifts the sun a little higher.',
      html: `<div><h4>Good morning, Ava</h4><p class="ma__sub" role="status"></p></div><div class="ma-sky"><i></i></div><ul class="ma__list">${['Get dressed', 'Eat breakfast', 'Brush teeth', 'Pack your bag', 'Shoes on'].map((t) => `<li><button class="ma__tick" type="button" aria-pressed="false">${t}</button></li>`).join('')}</ul><button class="ma__go" type="button" style="margin-top:auto">Start again tomorrow</button>`,
      run(r) {
        const t = [...r.querySelectorAll('.ma__tick')], sun = r.querySelector('.ma-sky i');
        const paint = () => { const n = t.filter((b) => b.getAttribute('aria-pressed') === 'true').length; sun.style.setProperty('--up', n / t.length); r.querySelector('.ma__sub').textContent = n === t.length ? 'The sun’s up. Off you go!' : `${t.length - n} to go before the bus`; };
        r.addEventListener('click', (e) => {
          if (e.target.matches('.ma__tick')) press(e.target, e.target.getAttribute('aria-pressed') !== 'true'); else if (e.target.matches('.ma__go')) t.forEach((b) => press(b, false)); else return;
          paint();
        });
        paint();
      } },
    pack: { tint: 'start', name: 'Suitcase', text: 'Say how long and what kind of trip, and it counts the socks. It never forgets the charger.',
      html: `<div><h4>Suitcase</h4><p class="ma__sub">How long are you away?</p></div><div class="ma-step"><button type="button" data-n="-1" aria-label="One night less">−</button><p class="ma__big" role="status"></p><button type="button" data-n="1" aria-label="One night more">+</button></div><div class="ma__chips">${[['beach', 'Beach'], ['cold', 'Cold'], ['baby', 'Baby'], ['fancy', 'Fancy dinner']].map(([k, n]) => `<button type="button" data-k="${k}" aria-pressed="false">${n}</button>`).join('')}</div><ul class="ma__list ma-scroll" data-lenis-prevent></ul>`,
      run(r) {
        let n = 3; const on = new Set();
        const paint = () => {
          const L = [['Shirts', n + 1], ['Underwear', n + 1], ['Socks', on.has('beach') ? `${Math.ceil(n / 2) + 1} pairs` : `${n + 1} pairs`], ['Pants', Math.ceil(n / 3) + 1], ['Phone charger', 1]];
          if (on.has('beach')) L.unshift(['Swimsuits', n > 2 ? 2 : 1], ['Sunscreen', 1]);
          if (on.has('cold')) L.unshift(['Warm coat', 1], ['Sweaters', Math.ceil(n / 2)]);
          if (on.has('baby')) L.unshift(['Diapers', (n + 1) * 7], ['Tiny outfits', (n + 1) * 2]);
          if (on.has('fancy')) L.unshift(['Nice shoes', '1 pair']);
          r.querySelector('.ma__big').textContent = `${n} ${n === 1 ? 'night' : 'nights'}`;
          r.querySelector('.ma__list').innerHTML = L.map(([a, b]) => `<li><span>${a}</span><em>${b}</em></li>`).join('');
        };
        r.addEventListener('click', (e) => {
          const b = e.target.closest('button'); if (!b) return;
          if (b.dataset.n) n = Math.min(14, Math.max(1, n + +b.dataset.n)); else { const k = b.dataset.k; on.has(k) ? on.delete(k) : on.add(k); press(b, on.has(k)); }
          paint();
        });
        paint();
      } },
    head: { tint: 'l1', name: 'Headache diary', text: 'One tap a day. When the doctor asks “how often?”, you hand over the answer.',
      html: `<div><h4>Headaches</h4><p class="ma__sub">This week</p></div><ul class="ma-week"></ul><div><p style="margin-bottom:9px">How bad is it today?</p><div class="ma-scale">${[0, 1, 2, 3, 4, 5].map((i) => `<button type="button" data-v="${i}" aria-pressed="false">${i}</button>`).join('')}</div></div><p class="ma__big" role="status" style="margin-top:auto"></p><p class="ma__say">To show the doctor: this week’s days and how bad each one was.</p>`,
      run(r) {
        const v = [1, 4, 0, 3, 1, 0, 0], D = ['T', 'F', 'S', 'S', 'M', 'T', 'W'];
        const week = r.querySelector('.ma-week'); week.innerHTML = D.map((d) => `<li><i></i>${d}</li>`).join('');
        const paint = () => { [...week.children].forEach((li, i) => { li.style.setProperty('--v', v[i]); li.classList.toggle('bad', v[i] > 2); }); const n = v.filter((x) => x > 2).length; r.querySelector('.ma__big').textContent = `${n} bad ${n === 1 ? 'day' : 'days'} out of 7`; };
        r.querySelector('.ma-scale').addEventListener('click', (e) => { const x = e.target.dataset.v; if (!x) return; v[6] = +x; r.querySelectorAll('[data-v]').forEach((b) => press(b, b === e.target)); paint(); });
        paint();
      } },
    jar: { tint: 'listings', name: 'Beach jar', text: 'A savings jar the whole family can drop money into, and watch it fill up.',
      html: `<div><h4>Beach trip</h4><p class="ma__sub">We need $600</p></div><div class="ma-jar"><i></i><p></p></div><p class="ma__big" role="status" style="text-align:center;margin:auto 0"></p><div class="ma__two">${[5, 20, 50].map((a) => `<button class="ma__go" type="button" data-a="${a}">+ $${a}</button>`).join('')}</div>`,
      run(r) {
        let s = 340; const goal = 600;
        const paint = () => { const w = Math.ceil((goal - s) / 20); r.querySelector('.ma-jar').style.setProperty('--w', `${s / goal * 100}%`); r.querySelector('.ma-jar p').textContent = `$${s}`; r.querySelector('.ma__big').textContent = s >= goal ? 'That’s the beach. Go pack.' : `${w} ${w === 1 ? 'week' : 'weeks'} to go at $20 a week`; };
        r.addEventListener('click', (e) => { const a = +e.target.dataset.a; if (a) { s = Math.min(goal, s + a); paint(); } });
        paint();
      } },
  };
  // The gallery: each [data-live] picture is swapped for the working app of that name.
  const money = (c) => `$${(c / 100).toLocaleString('en-US', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
  const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
  const LIVE = {
    chores: { name: 'Chore Bank',
      html: `<div><h4>Chore Bank</h4><p class="ma__sub" role="status"></p></div><div class="ma__kid" data-kid="0"></div><div class="ma__kid" data-kid="1"></div><ul class="ma__list"></ul><button class="ma__go" type="button" style="margin-top:auto">Start a new week</button>`,
      run(r) {
        const KIDS = [{ n: 'Leo', has: 28, goal: 40, want: 'skateboard', c: '#c2551f' }, { n: 'Maya', has: 24, goal: 30, want: 'paint set', c: '#6a43d6' }];
        const jobs = [['Dishes', 0, 2], ['Mow the lawn', 0, 5], ['Walk the dog', 1, 2], ['Wash the car', 1, 4]].map(([t, k, p]) => ({ t, k, p, d: false }));
        const list = r.querySelector('.ma__list');
        const paint = () => {
          KIDS.forEach((k, i) => { r.querySelector(`[data-kid="${i}"]`).innerHTML = `<p><b>${k.n}</b><span>${k.has >= k.goal ? `Got the ${k.want}!` : `$${k.has} of $${k.goal}, ${k.want}`}</span></p><div class="ma__bar"><i style="--w:${Math.min(100, k.has / k.goal * 100)}%;--c:${k.c}"></i></div>`; });
          redraw(list, jobs.map((j, i) => `<li><button class="ma__tick" type="button" data-i="${i}" aria-pressed="${j.d}">${j.t}</button><em>${KIDS[j.k].n}, $${j.p}</em></li>`).join(''));
          const left = jobs.filter((j) => !j.d).length, won = KIDS.filter((k) => k.has >= k.goal);
          r.querySelector('.ma__sub').textContent = won.length ? `${won.map((k) => k.n).join(' and ')} made it` : left ? `${left} jobs up for grabs`.replace('1 jobs', '1 job') : 'All done this week';
        };
        r.addEventListener('click', (e) => {
          const b = e.target.closest('button'); if (!b) return;
          if (b.dataset.i) { const j = jobs[b.dataset.i]; j.d = !j.d; KIDS[j.k].has += j.d ? j.p : -j.p; } else jobs.forEach((j) => { j.d = false; });
          paint();
        });
        paint();
      } },
    split: { name: 'Trip Split',
      html: `<div><h4>Beach house</h4><p class="ma__sub">Six people, split evenly</p></div><div role="status"><p class="ma__sum"></p><p class="ma__sub"></p></div><div class="ma__chips" role="group" aria-label="Show"><button type="button" data-v="costs" aria-pressed="true">Costs</button><button type="button" data-v="owes" aria-pressed="false">Who owes who</button></div><ul class="ma__list ma-scroll" data-lenis-prevent style="max-height:178px"></ul><form class="ma-form"><input type="text" name="t" maxlength="24" placeholder="Groceries" aria-label="What was it for?" autocomplete="off"><input type="number" name="a" min="0.01" max="9999" step="0.01" placeholder="$" aria-label="How much, in dollars" inputmode="decimal"><select name="w" aria-label="Who paid?"></select><button class="ma__go" type="submit">Add</button></form>`,
      run(r) {
        const WHO = ['You', 'Priya', 'Marcus', 'Jo', 'Sam', 'Nina'], costs = [['Groceries', 14400, 0], ['Gas', 6200, 1], ['Boat day', 21000, 2]];
        const f = r.querySelector('form'), list = r.querySelector('.ma__list'), sum = r.querySelector('.ma__sum');
        let view = 'costs';
        f.w.innerHTML = WHO.map((w, i) => `<option value="${i}">${w} paid</option>`).join('');
        const paint = () => {
          // everyone's balance in cents; any odd cents go to the first few people so it always adds up
          const total = costs.reduce((s, c) => s + c[1], 0), each = Math.floor(total / 6), odd = total % 6;
          const bal = WHO.map((_, i) => costs.reduce((s, c) => s + (c[2] === i ? c[1] : 0), 0) - each - (i < odd ? 1 : 0));
          sum.textContent = money(Math.abs(bal[0])); sum.nextElementSibling.textContent = bal[0] > 0 ? 'is owed to you' : bal[0] < 0 ? 'is what you owe' : 'You’re all square';
          if (view === 'costs') list.innerHTML = costs.map(([t, a, w]) => `<li><span>${esc(t)}<small>${WHO[w]} paid</small></span><em>${money(a)}</em></li>`).reverse().join('');
          else {
            const b = [...bal], out = [];
            for (;;) {
              const to = b.indexOf(Math.max(...b)), from = b.indexOf(Math.min(...b)), a = Math.min(b[to], -b[from]);
              if (a <= 0) break;
              b[to] -= a; b[from] += a; out.push(`<li><span>${WHO[from]} ${from ? 'pays' : 'pay'} ${to ? WHO[to] : 'you'}</span><em>${money(a)}</em></li>`);
            }
            list.innerHTML = out.join('') || '<li>Nobody owes anybody</li>';
          }
          list.scrollTop = 0;
          r.querySelectorAll('[data-v]').forEach((x) => press(x, x.dataset.v === view));
        };
        r.addEventListener('click', (e) => { const v = e.target.dataset.v; if (v) { view = v; paint(); } });
        f.addEventListener('submit', (e) => {
          e.preventDefault();
          const a = Math.round(+f.a.value * 100); if (!(a > 0)) return f.a.focus();
          costs.push([f.t.value.trim() || 'Something', a, +f.w.value]); f.t.value = f.a.value = ''; view = 'costs'; paint();
        });
        paint();
      } },
    quote: { name: 'Quote Kit',
      html: `<div><h4>Deck repair</h4><p class="ma__sub">For Dana</p></div><div role="status"><p class="ma__sum"></p><p class="ma__sub"></p></div><ul class="ma__list"></ul><button class="ma__go" type="button" data-send style="margin-top:auto">Send quote</button>`,
      run(r) {
        const L = [['New boards', '$70 each', 7000, 14, 1], ['Railing', '$40 a foot', 4000, 16, 4], ['Steps', '$150 each', 15000, 0, 1], ['Haul away', '$220 a load', 22000, 1, 1]].map(([n, u, p, q, s]) => ({ n, u, p, q, s }));
        const list = r.querySelector('.ma__list'), send = r.querySelector('[data-send]'); let sent = false;
        const paint = () => {
          const t = L.reduce((s, l) => s + l.p * l.q, 0);
          r.querySelector('.ma__sum').textContent = money(t);
          r.querySelector('.ma__sum + .ma__sub').textContent = sent ? 'Dana would have it by now. This one’s a sample.' : t ? 'Ready to send' : 'Add something first';
          send.textContent = sent ? 'Sent' : 'Send quote';
          redraw(list, L.map((l, i) => `<li><span>${l.n}<small>${l.u}</small></span><span class="ma__qty"><button type="button" data-i="${i}" data-s="-1" aria-label="Less: ${l.n}">−</button><b>${l.q}</b><button type="button" data-i="${i}" data-s="1" aria-label="More: ${l.n}">+</button></span></li>`).join(''));
        };
        r.addEventListener('click', (e) => {
          const b = e.target.closest('button'); if (!b) return;
          if (b === send) sent = L.some((l) => l.q); else { const l = L[b.dataset.i]; l.q = Math.min(99, Math.max(0, l.q + l.s * b.dataset.s)); sent = false; }
          paint();
        });
        paint();
      } },
    nana: { name: 'Nana’s Kitchen',
      html: `<div><h4>Sunday gravy</h4><p class="ma__sub">From Nana’s recipe tin</p></div><div class="ma-body" style="flex:1;display:flex;flex-direction:column;gap:14px"></div><div class="ma__two"></div>`,
      run(r) {
        const body = r.querySelector('.ma-body'), foot = r.querySelector('.ma__two'), Q = { 3: ['1 can', '2 cloves', 'Half'], 6: ['2 cans', '4 cloves', '1 whole'], 12: ['4 cans', '8 cloves', '2 whole'] };
        const FOOD = [['Tomatoes', '“The good ones”'], ['Garlic', '“More if it’s cold out”'], ['Onion', '“Take it out after!”'], ['Olive oil', '“Don’t be shy”']];
        const STEPS = [['Warm the oil, low and slow.', '“If it smokes, start over.”'], ['Garlic in, just until it smells good.', '“Don’t walk away.”'], ['Add the tomatoes and the onion.', '“Crush them with your hands.”'], ['Let it bubble gently for two hours.', '“Stir it when you walk past.”'], ['Take out the onion. Taste it. Call everyone.', '“Somebody set the table.”']];
        let n = 6, at = -1;
        const paint = () => {
          if (at < 0) {
            redraw(body, `<div class="ma__chips" role="group" aria-label="How many are eating?">${[3, 6, 12].map((x) => `<button type="button" data-n="${x}" aria-pressed="${x === n}">Serves ${x}</button>`).join('')}</div><ul class="ma__list">${FOOD.map(([a, b], i) => `<li><span>${a}<small>${b}</small></span><em>${Q[n][i] || 'A good pour'}</em></li>`).join('')}</ul>`);
            foot.innerHTML = '<button class="ma__go" type="button" data-s="1">Start cooking</button>';
          } else {
            body.innerHTML = `<div class="ma__bar"><i style="--w:${(at + 1) / STEPS.length * 100}%"></i></div><div class="ma-cook" role="status"><p>Step ${at + 1} of ${STEPS.length}</p><p class="ma__big">${STEPS[at][0]}</p><p>${STEPS[at][1]}</p></div>`;
            foot.innerHTML = `<button class="ma__go" type="button" data-s="-1">Back</button><button class="ma__go" type="button" data-s="1">${at === STEPS.length - 1 ? 'Dinner!' : 'Next'}</button>`;
          }
        };
        r.addEventListener('click', (e) => {
          const d = e.target.dataset;
          if (d.n) { n = +d.n; paint(); }
          else if (d.s) { at += +d.s; if (at >= STEPS.length) at = -1; paint(); (foot.querySelector(`[data-s="${d.s}"]`) || foot.lastElementChild).focus({ preventScroll: true }); }
        });
        paint();
      } },
    turns: { name: 'Garden Turns',
      html: `<div><h4>June watering</h4><p class="ma__sub">Tap an empty day to take it</p></div><div class="ma-cal"></div><p class="ma-key"><span style="--c:#bfe3d3">Covered</span><span style="--c:#1d6a53">You</span></p><p class="ma__big"></p><p class="ma__say" role="status">Tap a green day to see whose it is.</p>`,
      run(r) {
        const who = { 2: 'Ruth', 4: 'Dee', 8: 'Omar', 11: 'You', 15: 'Ruth', 18: 'Dee', 22: 'Omar', 25: 'You', 29: 'Ruth' }, cal = r.querySelector('.ma-cal'), say = r.querySelector('.ma__say');
        const paint = () => {
          redraw(cal, Array.from({ length: 30 }, (_, i) => i + 1).map((d) => `<button type="button" data-d="${d}" class="${who[d] === 'You' ? 'me' : who[d] ? 'on' : ''}" aria-label="June ${d}, ${who[d] ? (who[d] === 'You' ? 'your turn' : who[d]) : 'open'}">${d}</button>`).join(''));
          const mine = Object.keys(who).filter((d) => who[d] === 'You').map((d) => nth(+d));
          r.querySelector('.ma__big').textContent = !mine.length ? 'You’re off all month' : mine.length > 3 ? `You have ${mine.length} days` : `You water on the ${mine.join(', ').replace(/, ([^,]*)$/, ' and $1')}`;
        };
        cal.addEventListener('click', (e) => {
          const d = e.target.dataset.d; if (!d) return;
          if (who[d] === 'You') { delete who[d]; say.textContent = `The ${nth(+d)} is open again. Everyone gets a nudge.`; }
          else if (who[d]) say.textContent = `${who[d]} has the ${nth(+d)}.`;
          else { who[d] = 'You'; say.textContent = `The ${nth(+d)} is yours.`; }
          paint();
        });
        paint();
      } },
    house: { name: 'House Binder',
      html: `<div><h4>Our house</h4><p class="ma__sub">Next thing due</p></div><div class="ma-due"><div class="ma-ring"></div><div role="status"><p class="ma__big"></p><button class="ma__go" type="button">Done it</button></div></div><input class="ma-find" type="search" placeholder="Try “paint” or “leak”" aria-label="Search the house"><ul class="ma__list ma-scroll" data-lenis-prevent style="max-height:290px"></ul>`,
      run(r) {
        const due = [['Furnace filter', 9, 90], ['Clean the gutters', 21, 180], ['Smoke alarm batteries', 40, 180]];
        const THINGS = [['Hallway paint', 'Eggshell, tin in the garage', 'color wall'], ['Plumber', 'Rosa, 555-0142', 'leak water pipe sink phone'], ['Water shutoff', 'Behind the dryer', 'leak plumber pipe flood'], ['Furnace filter', '16 x 25, hall closet', 'heat air size'], ['Fridge', 'Warranty until 2031', 'kitchen broken'], ['Spare key', 'Next door, with June', 'lock door'], ['Kitchen paint', 'Satin, under the sink', 'color wall']];
        const find = r.querySelector('.ma-find'), ring = r.querySelector('.ma-ring');
        const top = () => { due.sort((a, b) => a[1] - b[1]); const [n, d, of] = due[0]; ring.innerHTML = `<span>${d}<small>days</small></span>`; ring.style.setProperty('--w', `${(1 - d / of) * 100}%`); ring.style.setProperty('--c', d < 14 ? '#c2551f' : '#1d7a5f'); r.querySelector('.ma__big').textContent = n; };
        const list = () => { const q = find.value.trim().toLowerCase(), m = THINGS.filter((t) => t.join(' ').toLowerCase().includes(q)); r.querySelector('.ma__list').innerHTML = m.map(([a, b]) => `<li><span>${a}<small>${b}</small></span></li>`).join('') || '<li>Not in the binder yet</li>'; };
        r.querySelector('.ma__go').addEventListener('click', () => { due[0][1] = due[0][2]; top(); });
        find.addEventListener('input', list);
        top(); list();
      } },
  };
  document.querySelectorAll('[data-live]').forEach((pic) => {
    const a = LIVE[pic.dataset.live]; if (!a) return;
    const el = document.createElement('div'); el.className = 'ma'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', a.name); el.innerHTML = a.html;
    pic.querySelector('.sc')?.remove(); pic.append(el); pic.classList.add('is-live'); a.run(el);
  });

  const made = {}, link = about.querySelector('a');
  const show = (k) => {
    const a = APPS[k];
    if (!made[k]) { const el = made[k] = document.createElement('div'); el.className = 'ma'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', a.name); el.innerHTML = a.html; stage.append(el); a.run(el); }
    Object.entries(made).forEach(([n, el]) => { el.hidden = n !== k; });
    picks.forEach((b) => press(b, b.dataset.maPick === k));
    about.querySelector('h3').textContent = a.name; about.querySelector('p').textContent = a.text;
    link.dataset.fill = `Something like ${a.name.replace('?', '')}, but for `;
    stage.dataset.tint = a.tint;
  };
  picks.forEach((b) => b.addEventListener('click', () => show(b.dataset.maPick)));
  show('garden');
})();
