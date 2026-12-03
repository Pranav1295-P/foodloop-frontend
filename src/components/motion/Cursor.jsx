import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { useFinePointer } from '../../hooks/useMediaQuery';

const TRAIL = 5;
const INTERACTIVE = 'a, button, [role="button"], [role="option"], [role="tab"], label[for], summary, input[type="checkbox"], input[type="range"], input[type="file"]';

const readState = (target) => {
  if (!(target instanceof Element)) return ['hidden', ''];
  if (target.closest('.leaflet-container, select')) return ['hidden', ''];
  if (target.closest('input:not([type="checkbox"]):not([type="range"]):not([type="file"]), textarea')) return ['text', ''];
  const labelled = target.closest('[data-cursor]');
  if (labelled) return ['label', labelled.dataset.cursor];
  const control = target.closest(INTERACTIVE);
  if (control) return control.matches(':disabled') ? ['default', ''] : ['link', ''];
  return ['default', ''];
};

/* The dot sits exactly on the pointer so aiming never lags; only the ring and
   trail are eased. It is aria-hidden, ignores pointer events and is replaced by
   the native cursor over text fields, the map and on touch devices. */
export default function Cursor() {
  const root = useRef(null);
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  const enabled = fine && !reduced;

  useEffect(() => {
    if (!enabled) return undefined;
    const el = root.current;
    const dot = el.querySelector('.cursor-dot');
    const ring = el.querySelector('.cursor-ring');
    const label = ring.querySelector('span');
    const trail = [...el.querySelectorAll('.cursor-trail')];
    const pos = { x: -100, y: -100 };
    const eased = { x: -100, y: -100 };
    const points = trail.map(() => ({ x: -100, y: -100 }));
    let raf = 0;
    let seen = false;

    const move = (n, p) => { n.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`; };

    const tick = () => {
      eased.x += (pos.x - eased.x) * 0.2;
      eased.y += (pos.y - eased.y) * 0.2;
      move(ring, eased);
      let lead = pos;
      let moving = Math.hypot(pos.x - eased.x, pos.y - eased.y) > 0.3;
      points.forEach((p, i) => {
        p.x += (lead.x - p.x) * 0.36;
        p.y += (lead.y - p.y) * 0.36;
        const gap = Math.hypot(pos.x - p.x, pos.y - p.y);
        if (gap > 0.3) moving = true;
        move(trail[i], p);
        trail[i].style.opacity = Math.min(gap / 60, 0.55) * (1 - i / TRAIL);
        lead = p;
      });
      raf = moving ? requestAnimationFrame(tick) : 0;
    };

    const onMove = (e) => {
      if (e.pointerType === 'touch') return;
      pos.x = e.clientX;
      pos.y = e.clientY;
      if (!seen) {
        seen = true;
        Object.assign(eased, pos);
        points.forEach((p) => Object.assign(p, pos));
        document.documentElement.classList.add('has-cursor');
      }
      move(dot, pos);
      const [state, text] = readState(e.target);
      if (el.dataset.state !== state) el.dataset.state = state;
      if (text && label.textContent !== text) label.textContent = text;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onDown = () => { el.dataset.down = 'true'; };
    const onUp = () => { el.dataset.down = 'false'; };
    const onLeave = () => { el.dataset.state = 'hidden'; };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove('has-cursor');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div ref={root} className="cursor-root" data-state="hidden" aria-hidden="true">
      {Array.from({ length: TRAIL }, (_, i) => <div key={i} className="cursor-trail" style={{ opacity: 0 }} />)}
      <div className="cursor-ring"><b><span /></b></div>
      <div className="cursor-dot" />
    </div>
  );
}
