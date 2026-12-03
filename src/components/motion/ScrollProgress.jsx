import { motion, useScroll, useSpring } from 'motion/react';

export default function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, restDelta: 0.001 });
  return (
    <motion.div
      aria-hidden="true"
      className="print-hide fixed inset-x-0 top-0 z-[70] h-[3px] origin-left"
      style={{ scaleX, background: 'var(--heat)' }}
    />
  );
}
