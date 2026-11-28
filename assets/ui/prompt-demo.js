// The hero window: a prompt is typed into the message box, sent, and the answer streams in, as it does in the Claude app.
// It loops through the examples on its own; clicking one of the buttons under the box plays that example straight away.
// With reduced motion nothing animates: a click just shows that example's question and answer.
const EXAMPLES = [
  { ask: 'A customer asked if we deliver on Sundays. We don\'t. Write a friendly reply, two sentences.',
    ans: 'Thanks for asking. We deliver Monday to Saturday, so a Sunday order would reach you first thing Monday. Would you like me to book that in?' },
  { ask: 'Here are my notes from three client calls. What do they have in common?',
    ans: '1. All three asked about turnaround time before price.\n2. Two were referred by the same customer.\n3. None had seen your booking page.' },
  { ask: 'Plan my week from this to-do list. Put the two deadlines first.',
    ans: 'Mon: Quote for the Hill Street job (due Tue).\nTue: Send the supplier order (due Wed).\nWed to Fri: Invoices, website photos, follow-up calls.' },
];
const box = document.querySelector('[data-prompt-demo]');
if (box) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ask = box.querySelector('[data-pd-ask]'), ans = box.querySelector('[data-pd-ans]'), type = box.querySelector('[data-pd-type]');
  const tries = [...box.querySelectorAll('[data-pd-try]')];
  const mark = n => tries.forEach(b => b.classList.toggle('is-on', +b.dataset.pdTry === n));
  let run = 0; // each new play gets a number; an older play stops as soon as it sees it is no longer the current one
  const wait = (ms, id) => new Promise((ok, stop) => setTimeout(() => (id === run ? ok() : stop()), ms));
  const shown = async id => { while (document.hidden) await wait(400, id); };

  async function play(n, id) {
    const ex = EXAMPLES[n];
    mark(n);
    box.classList.remove('is-answering', 'is-streaming', 'is-sending', 'is-typing');
    ask.textContent = ''; ans.textContent = ''; type.textContent = '';
    await wait(400, id);
    box.classList.add('is-typing');
    for (const ch of ex.ask) { await shown(id); type.textContent += ch; await wait(ch === ' ' ? 30 : 20, id); }
    await wait(450, id);
    box.classList.add('is-sending'); await wait(160, id);
    box.classList.remove('is-sending', 'is-typing'); type.textContent = ''; ask.textContent = ex.ask;
    await wait(600, id);
    box.classList.add('is-answering', 'is-streaming');
    for (const part of ex.ans.split(/(\s+)/)) { await shown(id); ans.textContent += part; if (part.trim()) await wait(50, id); }
    box.classList.remove('is-streaming');
  }
  async function loop(from, firstDelay) {
    const id = ++run;
    try {
      if (firstDelay) await wait(firstDelay, id);
      for (let n = from; ; n = (n + 1) % EXAMPLES.length) { await play(n, id); await wait(5000, id); }
    } catch { /* a newer play took over */ }
  }
  tries.forEach(b => b.addEventListener('click', () => {
    const n = +b.dataset.pdTry;
    if (still) { run++; mark(n); ask.textContent = EXAMPLES[n].ask; ans.textContent = EXAMPLES[n].ans; box.classList.add('is-answering'); return; }
    loop(n, 0);
  }));
  mark(0);
  if (!still) loop(1, 3000);
}
