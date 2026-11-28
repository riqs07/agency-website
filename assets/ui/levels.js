// The level story (Training and the home page): one level per screen. Scrolling moves through the levels; the rail on the panel shows which of the three levels
// you are on and jumps to one (the free starting session comes first and has no stop). The example session below follows the level you were last on.
(() => {
  const story = document.querySelector('.ts-story');
  if (!story) return;
  const layers = [...story.querySelectorAll('.ts-layer')], texts = [...story.querySelectorAll('.ts-text')], stops = [...story.querySelectorAll('[data-go]')];
  const chats = [...document.querySelectorAll('.ts-chat')];
  const KEYS = ['start', 'l1', 'l2', 'l3'];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let at = -1;
  const span = () => story.offsetHeight - innerHeight;
  const go = (f) => { const y = story.offsetTop + span() * ((f + .5) / 4); if (window.fxLenis) window.fxLenis.scrollTo(y, { immediate: reduce, duration: 1.2 }); else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' }); };
  const tick = () => {
    const p = Math.min(.999, Math.max(0, (scrollY - story.offsetTop) / span()));
    const i = Math.floor(p * 4);
    if (i === at) return; at = i;
    [layers, texts].forEach((set) => set.forEach((el, j) => el.classList.toggle('is-on', j === i)));
    stops.forEach((b) => { const on = +b.dataset.go === i; b.classList.toggle('is-on', on); b.setAttribute('aria-current', on ? 'step' : 'false'); });
    chats.forEach((c) => { c.hidden = c.dataset.for !== KEYS[i]; });
  };
  addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick); tick();
  stops.forEach((b) => b.addEventListener('click', () => go(+b.dataset.go)));
})();
