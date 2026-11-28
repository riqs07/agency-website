// Wraps each prompt (<pre>) in an article so it looks like the Claude app's message box. Copy and the orange button both copy the prompt.
const icon = new URL('../icons/claude.svg', import.meta.url).href;
document.querySelectorAll('.post pre').forEach(pre => {
  const box = document.createElement('div');
  box.className = 'cl-box';
  pre.replaceWith(box);
  box.innerHTML = `<p class="cl-box__hi"><img src="${icon}" alt="" width="28" height="28">Paste this into Claude</p>
<div class="cl-box__in"><div class="cl-box__row"><span class="cl-box__plus" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M8 3v10M3 8h10"/></svg></span><button class="cl-box__copy" type="button">Copy</button><button class="cl-box__send" type="button" aria-label="Copy prompt"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5"/></svg></button></div></div>`;
  box.querySelector('.cl-box__in').prepend(pre);
  const btn = box.querySelector('.cl-box__copy');
  const copy = async () => {
    try { await navigator.clipboard.writeText(pre.textContent); btn.textContent = 'Copied'; }
    catch { btn.textContent = 'Select and copy'; }
    setTimeout(() => { btn.textContent = 'Copy'; }, 2000);
  };
  btn.addEventListener('click', copy);
  box.querySelector('.cl-box__send').addEventListener('click', copy);
});
