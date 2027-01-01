// Personal page: the three buttons swap the example app and its liquid colour; tapping a row in the app checks it off.
(() => {
  const stage = document.querySelector('[data-apps]');
  if (!stage) return;
  const apps = [...stage.querySelectorAll('.ps-app')], picks = [...document.querySelectorAll('[data-app-pick]')];
  picks.forEach((b) => b.addEventListener('click', () => {
    picks.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    apps.forEach((a) => { const on = a.dataset.app === b.dataset.appPick; a.hidden = !on; a.classList.toggle('is-in', on); });
    stage.dataset.tint = b.dataset.tone;
  }));
  stage.addEventListener('click', (e) => {
    const row = e.target.closest('li button');
    if (row) row.setAttribute('aria-pressed', String(row.getAttribute('aria-pressed') !== 'true'));
  });
})();
