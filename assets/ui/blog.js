// Resources and the agent hub: the topic filter on the left, and the starter quiz picking guides.
// The liquid covers on the cards come from covers.js.
(() => {
  const grid = document.querySelector('.bl__grid');
  if (!grid) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cards = [...grid.querySelectorAll('.bc')];

  /* topic filter */
  const nav = document.querySelector('.bl__nav');
  const btns = [...nav.querySelectorAll('button')];
  const picksBtn = nav.querySelector('[data-topic="picks"]');
  let picks = null;   // { topic, slugs } from the quiz
  cards.forEach((c, i) => { c.style.viewTransitionName = 'bc-' + i; });
  function show(topic) {
    const apply = () => {
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.topic === topic)));
      const mine = topic === 'picks' && picks ? picks.slugs : [];
      cards.forEach((c) => {
        const pick = mine.includes(c.dataset.slug);
        c.hidden = !(topic === 'all' || pick || c.dataset.topic === (topic === 'picks' ? picks && picks.topic : topic));
        c.classList.toggle('is-for-you', pick);
        c.style.order = pick ? -1 : '';
      });
    };
    if (document.startViewTransition && !reduce) document.startViewTransition(apply); else apply();
  }
  btns.forEach((b) => b.addEventListener('click', () => show(b.dataset.topic)));
  const fromHash = () => { const t = location.hash.slice(1); if (btns.some((b) => b.dataset.topic === t)) { show(t); document.getElementById('resources').scrollIntoView(); } };
  fromHash(); addEventListener('hashchange', fromHash);

  // the starter quiz: its result picks a topic and a few guides
  document.addEventListener('starter:result', (e) => {
    picks = e.detail;
    picksBtn.hidden = !picks;
    if (picks) picksBtn.querySelector('span').textContent = cards.filter((c) => picks.slugs.includes(c.dataset.slug) || c.dataset.topic === picks.topic).length;
    show(picks ? 'picks' : 'all');
  });
})();
