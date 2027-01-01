// Spot the mistake (Enablement): three AI answers, each with one line worth checking. Tap a line to find out.
(() => {
  const card = document.querySelector('.spot__card');
  if (!card) return;
  const ROUNDS = [
    { q: 'Roast chicken for Sunday', lines: ['Roast it at 425°F, breast side up.', 'It’s done at 145°F in the thickest part.', 'Let it rest ten minutes before carving.'], bad: 1,
      yes: 'Good catch. Chicken needs to reach 165°F.', no: 'It’s the 145°F. Chicken needs to reach 165°F.', why: 'Check any number that could hurt someone.' },
    { q: 'A rainy Monday with the kids', lines: ['Start slow with pancakes at home.', 'The science museum opens at 9 on Mondays.', 'Bring snacks, and leave before nap time.'], bad: 1,
      yes: 'Exactly. That could be out of date, or wrong.', no: 'It’s the opening time. That could be out of date, or wrong.', why: 'Check hours, prices and dates at the source.' },
    { q: 'My wedding toast', lines: ['Open with how the two of you met.', 'Tell one story that only you could tell.', 'Quote Gandhi: “Be the change you wish to see in the world.”'], bad: 2,
      yes: 'Nicely spotted. There’s no good record of Gandhi saying that.', no: 'It’s the quote. There’s no good record of Gandhi saying that.', why: 'Look up a quote before you read it to a room.' },
  ];
  const q = card.querySelector('.spot__title'), lines = [...card.querySelectorAll('[data-line]')], say = card.querySelector('.spot__say'), next = card.querySelector('.spot__next');
  let r = 0;
  const load = () => {
    const x = ROUNDS[r]; q.textContent = x.q; say.textContent = ''; next.hidden = true;
    lines.forEach((b, i) => { b.textContent = x.lines[i]; b.disabled = false; b.className = ''; });
  };
  lines.forEach((b, i) => b.addEventListener('click', () => {
    const x = ROUNDS[r];
    lines.forEach((o, j) => { o.disabled = true; o.className = j === x.bad ? 'is-right' : 'is-miss'; });
    say.textContent = `${i === x.bad ? x.yes : x.no} ${x.why}`;
    next.textContent = r < ROUNDS.length - 1 ? 'Try another' : 'Start again'; next.hidden = false; next.focus({ preventScroll: true });
  }));
  next.addEventListener('click', () => { r = (r + 1) % ROUNDS.length; load(); lines[0].focus({ preventScroll: true }); });
  load();
})();
