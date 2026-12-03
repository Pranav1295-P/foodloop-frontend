import { useEffect, useRef } from 'react';
import { animate, useInView, useReducedMotion } from 'motion/react';

const format = (n, decimals) => n.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: decimals });

// Rolls from its previous value to the next. Non-numeric values render as-is.
export default function Counter({ value, suffix = '', className = '' }) {
  const ref = useRef(null);
  const last = useRef(0);
  const inView = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  const target = Number(value);
  const numeric = value !== '' && value !== null && Number.isFinite(target);
  const decimals = numeric && !Number.isInteger(target) ? 1 : 0;

  useEffect(() => {
    if (!numeric || !inView || !ref.current) return undefined;
    const node = ref.current;
    const from = last.current;
    last.current = target;
    const controls = animate(from, target, {
      duration: reduced || from === target ? 0 : 1.1,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (n) => { node.textContent = format(n, decimals) + suffix; }
    });
    return () => controls.stop();
  }, [target, numeric, inView, reduced, suffix, decimals]);

  if (!numeric) return <span className={className}>{value}</span>;
  return <span ref={ref} className={`tnum ${className}`}>{format(0, decimals) + suffix}</span>;
}
