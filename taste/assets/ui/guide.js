// the two-question guide: pick how much you use AI and what you want, and it names the level to start at
(() => {
  const form = document.querySelector('[data-quiz]'); if (!form) return;
  const out = form.querySelector('[data-quiz-result]');
  const LEVELS = {
    1: ['New to AI', 'You learn the basics on your own work, so using Claude or ChatGPT becomes a daily habit.'],
    2: ['Already using AI', 'You learn the capabilities you are not using yet, so you get more done with the tools you have.'],
    3: ['Automations and custom software', 'You learn to have AI run tasks for you, or to build your own tools.'],
  };
  const steps = [...document.querySelectorAll('.tr-step')];          // baseline, then levels 1 to 3
  const show = () => {
    const use = form.elements.use.value, want = form.elements.want.value;
    steps.forEach(s => s.classList.remove('is-pick'));
    if (use === '' || want === '') { out.hidden = true; return; }
    const goal = parseInt(want, 10);
    const start = use === '0' ? 1 : goal;                            // someone who rarely uses AI starts with the basics
    const [title, text] = LEVELS[start];
    form.querySelector('[data-quiz-label]').textContent = 'Start at Level ' + start;
    form.querySelector('[data-quiz-title]').textContent = title;
    form.querySelector('[data-quiz-text]').textContent = text + (goal > start ? ' From there you move up to Level ' + goal + ': ' + LEVELS[goal][0].toLowerCase() + '.' : '') + ' The free audit confirms it.';
    out.hidden = false;
    steps[start]?.classList.add('is-pick');
  };
  form.addEventListener('change', show);
  form.addEventListener('reset', () => setTimeout(show));
  form.addEventListener('submit', e => e.preventDefault());
})();
