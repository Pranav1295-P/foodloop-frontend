import { useId, useRef } from 'react';
import { motion, useInView } from 'motion/react';
import Counter from '../motion/Counter';

// Radial meter: one value against its 0-100% track.
export default function Gauge({ value, label, size = 220 }) {
  const ref = useRef(null);
  const id = useId();
  const seen = useInView(ref, { once: true });
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div ref={ref} role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="relative shrink-0" style={{ width: size, height: size, maxWidth: '100%' }}>
      <svg viewBox="0 0 200 200" className="h-full w-full rotate-[135deg]" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--ember)" /><stop offset=".45" stopColor="var(--saffron)" /><stop offset="1" stopColor="var(--leaf)" /></linearGradient>
        </defs>
        <circle cx="100" cy="100" r="84" stroke="var(--chart-track)" strokeWidth="18" strokeLinecap="round" pathLength="1" strokeDasharray="0.75 1" />
        {pct > 0 && <motion.circle cx="100" cy="100" r="84" stroke={`url(#${id})`} strokeWidth="18" strokeLinecap="round" pathLength="1" strokeDasharray="1 1" initial={{ strokeDashoffset: 1 }} animate={{ strokeDashoffset: seen ? 1 - 0.75 * (pct / 100) : 1 }} transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }} />}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="display text-5xl text-foreground"><Counter value={pct} suffix="%" /></span>
        <span className="mt-1 text-sm text-muted-foreground">{label}</span>
      </div>
    </div>
  );
}
