import { useEffect } from 'react';
import Lenis from 'lenis';
import { useReducedMotion } from 'motion/react';
import { useFinePointer } from '../../hooks/useMediaQuery';
import { setScroller } from '../../lib/scroll';

// Wheel smoothing for mouse users. Touch devices keep native scrolling.
export default function SmoothScroll() {
  const reduced = useReducedMotion();
  const fine = useFinePointer();

  useEffect(() => {
    if (reduced || !fine) return undefined;
    const lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1, autoRaf: true });
    setScroller(lenis);
    return () => {
      setScroller(null);
      lenis.destroy();
    };
  }, [reduced, fine]);

  return null;
}
