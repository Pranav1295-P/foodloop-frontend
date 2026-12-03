// Pointer feedback shared by every .btn: light follows the cursor, press ripples.
const track = (e) => {
  const btn = e.target instanceof Element && e.target.closest('.btn');
  if (!btn) return;
  const r = btn.getBoundingClientRect();
  btn.style.setProperty('--mx', `${e.clientX - r.left}px`);
  btn.style.setProperty('--my', `${e.clientY - r.top}px`);
};

const ripple = (e) => {
  const btn = e.target instanceof Element && e.target.closest('.btn');
  if (!btn || btn.disabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = btn.getBoundingClientRect();
  const dot = document.createElement('span');
  dot.className = 'ripple';
  dot.setAttribute('aria-hidden', 'true');
  dot.style.left = `${e.clientX - r.left}px`;
  dot.style.top = `${e.clientY - r.top}px`;
  dot.addEventListener('animationend', () => dot.remove());
  btn.append(dot);
};

export function installPressFeedback() {
  document.addEventListener('pointermove', track, { passive: true });
  document.addEventListener('pointerdown', ripple, { passive: true });
}
