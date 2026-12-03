import { useId, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

// Shows on hover and keyboard focus; Escape hides it.
export default function Tooltip({ text, side = 'top', children, className = '' }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const place = side === 'top' ? 'bottom-full mb-2.5' : 'top-full mt-2.5';
  return (
    <span
      className={`relative inline-flex ${className}`}
      onPointerEnter={(e) => e.pointerType !== 'touch' && setOpen(true)}
      onPointerLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
      aria-describedby={open ? id : undefined}
    >
      {children}
      <AnimatePresence>
        {open && (
          <span className={`pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 ${place}`}>
            <motion.span
              id={id}
              role="tooltip"
              initial={{ opacity: 0, y: side === 'top' ? 6 : -6, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.12 } }}
              transition={{ type: 'spring', stiffness: 460, damping: 28 }}
              className="block w-max max-w-60 rounded-xl bg-ink px-3 py-1.5 text-center text-sm font-medium text-on-ink shadow-lift"
            >
              {text}
            </motion.span>
          </span>
        )}
      </AnimatePresence>
    </span>
  );
}
