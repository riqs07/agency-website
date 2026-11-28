// the guide row: drag it sideways, or use the arrows
(() => {
  const rail = document.querySelector('.guide-row'); if (!rail) return;
  let down = false, x0 = 0, s0 = 0, moved = 0;
  rail.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; moved = 0; x0 = e.clientX; s0 = rail.scrollLeft; });
  addEventListener('pointermove', (e) => { if (!down) return; moved = Math.abs(e.clientX - x0); if (moved > 4) rail.classList.add('is-drag'); rail.scrollLeft = s0 - (e.clientX - x0); });
  addEventListener('pointerup', () => { if (!down) return; down = false; setTimeout(() => rail.classList.remove('is-drag'), 0); });
  document.querySelectorAll('[data-rail]').forEach((b) => b.addEventListener('click', () => rail.scrollBy({ left: +b.dataset.rail * rail.clientWidth * .8, behavior: 'smooth' })));
})();
