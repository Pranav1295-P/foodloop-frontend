import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useLocation } from 'react-router-dom';
import { scrollToTop } from '../../lib/scroll';

const EASE = [0.76, 0, 0.24, 1];

/* A heat-coloured sweep plus a soft rise on each route. The new page mounts
   immediately, so redirects and data loading are never delayed by animation. */
export default function PageTransition({ children }) {
  const { pathname } = useLocation();
  const reduced = useReducedMotion();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    scrollToTop(true);
  }, [pathname]);

  return (
    <>
      <motion.div key={pathname} initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45 }}>
        {children}
      </motion.div>
      {!reduced && (
        <motion.div
          key={`wipe-${pathname}`}
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-full origin-left"
          style={{ background: 'var(--heat)' }}
          initial={{ clipPath: 'inset(0 0 0 0)' }}
          animate={{ clipPath: 'inset(0 0 100% 0)' }}
          transition={{ duration: 0.7, ease: EASE }}
        />
      )}
    </>
  );
}
