import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { lockScroll } from '../../lib/scroll';

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])';
const stack = [];

function Panel({ onClose, title, subtitle, icon: Icon, role, size, closeOnBackdrop, busy, children, footer, hideClose, className }) {
  const panel = useRef(null);
  const titleId = useId();
  const close = useRef(onClose);
  const isBusy = useRef(busy);

  useEffect(() => {
    close.current = onClose;
    isBusy.current = busy;
  });

  useEffect(() => {
    const token = {};
    stack.push(token);
    const opener = document.activeElement;
    const unlock = lockScroll();
    const node = panel.current;
    // Land on the dialog itself so screen readers announce its title first.
    node.focus({ preventScroll: true });

    const onKey = (e) => {
      if (stack.at(-1) !== token || e.defaultPrevented) return;
      if (e.key === 'Escape' && !isBusy.current) {
        e.stopPropagation();
        close.current?.();
      }
      if (e.key !== 'Tab') return;
      const items = [...node.querySelectorAll(FOCUSABLE)].filter((n) => n.offsetParent !== null);
      if (!items.length) return;
      const [head, tail] = [items[0], items.at(-1)];
      if (e.shiftKey && (document.activeElement === head || document.activeElement === node)) {
        e.preventDefault();
        tail.focus();
      } else if (!e.shiftKey && document.activeElement === tail) {
        e.preventDefault();
        head.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(token), 1);
      unlock();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  return (
    <motion.div
      className="modal-backdrop fixed inset-0 z-[60] flex items-end justify-center bg-ink/60 p-0 backdrop-blur-[6px] sm:items-center sm:p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      transition={{ duration: 0.25 }}
      onMouseDown={(e) => { if (closeOnBackdrop && !busy && e.target === e.currentTarget) onClose?.(); }}
    >
      <motion.div
        ref={panel}
        role={role}
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        data-lenis-prevent
        initial={{ opacity: 0, y: 46, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.97, transition: { duration: 0.18, ease: 'easeIn' } }}
        transition={{ type: 'spring', stiffness: 320, damping: 30 }}
        className={`modal-panel card flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-b-none shadow-lift outline-none sm:max-h-[min(90dvh,54rem)] sm:rounded-b-[1.75rem] ${size} ${className}`}
      >
        {title && (
          <header className="flex items-start gap-3.5 border-b px-5 py-4 sm:px-7 sm:py-5">
            {Icon && <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary"><Icon className="size-5" /></span>}
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="heading text-xl text-foreground sm:text-2xl">{title}</h2>
              {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
            </div>
            {!hideClose && (
              <button type="button" onClick={onClose} aria-label="Dismiss dialog" className="btn btn-ghost btn-icon print-hide -mr-2 shrink-0"><X /></button>
            )}
          </header>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" data-lenis-prevent>{children}</div>
        {footer && <footer className="print-hide flex flex-col-reverse gap-2.5 border-t bg-muted/50 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">{footer}</footer>}
      </motion.div>
    </motion.div>
  );
}

export default function Modal({ open, role = 'dialog', size = 'sm:max-w-xl', className = '', closeOnBackdrop = false, busy = false, ...props }) {
  return createPortal(
    <AnimatePresence>
      {open && <Panel key="panel" role={role} size={size} className={className} closeOnBackdrop={closeOnBackdrop} busy={busy} {...props} />}
    </AnimatePresence>,
    document.body
  );
}
