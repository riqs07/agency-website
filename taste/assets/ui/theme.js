// Dark mode switch. Loaded in <head> without defer so the saved choice applies before the page paints.
(function () {
  var root = document.documentElement, KEY = 'theme';
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved === 'dark') root.dataset.theme = 'dark';
  document.addEventListener('DOMContentLoaded', function () {
    var slot = document.querySelector('.nav__actions');
    if (!slot) return;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'theme-btn';
    btn.innerHTML = '<svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg><svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    function label() { btn.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'); }
    btn.addEventListener('click', function () {
      var dark = root.dataset.theme !== 'dark';
      if (dark) root.dataset.theme = 'dark'; else delete root.dataset.theme;
      try { localStorage.setItem(KEY, dark ? 'dark' : 'light'); } catch (e) {}
      label();
    });
    label();
    slot.prepend(btn);
  });
})();
