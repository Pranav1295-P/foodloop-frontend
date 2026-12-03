import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

const KEY = 'foodloop_intro_seen';
const seen = () => {
  try { return sessionStorage.getItem(KEY) === '1'; } catch { return true; }
};

/* Plays once per tab while fonts load. It is decorative: the app is already
   mounted underneath and the overlay never intercepts input. */
export default function Preloader() {
  const reduced = useReducedMotion();
  const [show, setShow] = useState(() => !seen());

  useEffect(() => {
    if (!show) return undefined;
    let live = true;
    try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode */ }
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const fonts = Promise.race([document.fonts?.ready ?? Promise.resolve(), wait(1800)]);
    Promise.all([fonts, wait(reduced ? 100 : 1150)]).then(() => { if (live) setShow(false); });
    return () => { live = false; };
  }, [show, reduced]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[90] grid place-items-center bg-ink text-on-ink"
          exit={{ clipPath: 'circle(0% at 50% 50%)' }}
          initial={{ clipPath: 'circle(150% at 50% 50%)' }}
          transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}
        >
          <motion.div className="flex flex-col items-center gap-6" exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.3 }}>
            <svg viewBox="0 0 120 120" className="h-28 w-28 -rotate-90" fill="none">
              <defs>
                <linearGradient id="pre-heat" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#ff6b3d" /><stop offset=".4" stopColor="#ffb42e" /><stop offset=".7" stopColor="#c9e56a" /><stop offset="1" stopColor="#2cc07a" />
                </linearGradient>
              </defs>
              <circle cx="60" cy="60" r="46" stroke="rgb(255 255 255 / .1)" strokeWidth="8" />
              <motion.circle cx="60" cy="60" r="46" stroke="url(#pre-heat)" strokeWidth="8" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.05, ease: [0.65, 0, 0.35, 1] }} />
            </svg>
            <span className="overflow-hidden">
              <motion.span className="display block text-3xl" initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}>FoodLoop</motion.span>
            </span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
