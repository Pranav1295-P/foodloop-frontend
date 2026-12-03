import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from 'motion/react';

// Endless strip that leans with scroll speed.
export default function Marquee({ items, className = '' }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 300 });
  const skewX = useTransform(velocity, [-1800, 0, 1800], reduced ? [0, 0, 0] : [8, 0, -8]);

  const row = (hidden) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((item) => (
        <span key={item} className="display flex items-center gap-8 pr-8 text-[clamp(2rem,5vw,4rem)]">
          {item}
          <svg viewBox="0 0 32 32" className="h-[0.5em] w-[0.5em]" fill="none" stroke="currentColor" strokeWidth="5" aria-hidden="true"><circle cx="16" cy="16" r="11" strokeDasharray="52 18" strokeLinecap="round" /></svg>
        </span>
      ))}
    </div>
  );
  return (
    <div ref={ref} className={`marquee overflow-hidden ${className}`}>
      <motion.div style={{ skewX }}>
        <div className="marquee-track">{row(false)}{row(true)}</div>
      </motion.div>
    </div>
  );
}
