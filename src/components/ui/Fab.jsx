import { useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react';

// Floating action that appears once the page's own button has scrolled away.
export default function Fab({ icon: Icon, label, onClick, after = 420 }) {
  const { scrollY } = useScroll();
  const [show, setShow] = useState(false);
  useMotionValueEvent(scrollY, 'change', (y) => setShow(y > after));
  return (
    <AnimatePresence>
      {show && (
        <motion.div initial={{ opacity: 0, scale: 0.6, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.6, y: 30 }} transition={{ type: 'spring', stiffness: 380, damping: 24 }} className="print-hide fixed bottom-6 left-1/2 z-40 -translate-x-1/2">
          <button type="button" onClick={onClick} className="btn btn-primary btn-lg shadow-lift"><Icon /><span>{label}</span></button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
