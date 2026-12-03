import { useEffect, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { dismissToast, getState, subscribe } from '../../lib/feedback';
import Modal from './Modal';

const TONE = {
  success: { icon: CheckCircle2, color: 'var(--leaf)' },
  error: { icon: AlertTriangle, color: 'var(--ember)' },
  info: { icon: Info, color: 'var(--saffron)' }
};
const LIFE = 5200;

function Toast({ item }) {
  const { icon: Icon, color } = TONE[item.type];
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (held) return undefined;
    const t = setTimeout(() => dismissToast(item.id), LIFE);
    return () => clearTimeout(t);
  }, [held, item.id]);

  return (
    <motion.li
      layout
      role={item.type === 'error' ? 'alert' : 'status'}
      initial={{ opacity: 0, x: 60, scale: 0.92 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 80, scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={{ left: 0.05, right: 0.8 }}
      onDragEnd={(_, info) => { if (info.offset.x > 90) dismissToast(item.id); }}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      className="on-ink pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-2xl bg-ink px-4 py-3.5 text-on-ink shadow-lift ring-1 ring-white/10"
    >
      <motion.span initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', delay: 0.12, stiffness: 420, damping: 16 }} style={{ color }} className="mt-0.5 shrink-0">
        <Icon className="size-5" />
      </motion.span>
      <div className="min-w-0 flex-1 text-sm">
        {item.title && <p className="font-semibold">{item.title}</p>}
        <p className={item.title ? 'text-on-ink-muted' : 'font-medium'}>{item.text}</p>
      </div>
      <button type="button" onClick={() => dismissToast(item.id)} aria-label="Dismiss notification" className="-m-1.5 rounded-full p-1.5 text-on-ink-muted transition-colors hover:text-on-ink"><X className="size-4" /></button>
      <motion.span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 origin-left" style={{ background: color }} initial={{ scaleX: 1 }} animate={{ scaleX: held ? 1 : 0 }} transition={{ duration: held ? 0.2 : LIFE / 1000, ease: 'linear' }} />
    </motion.li>
  );
}

export default function FeedbackHost() {
  const { toasts, dialog } = useSyncExternalStore(subscribe, getState);
  // Keep the last dialog's copy on screen while its exit animation plays.
  const [shown, setShown] = useState(null);
  if (dialog && dialog !== shown) setShown(dialog);

  return (
    <>
      <ul className="toast-host pointer-events-none fixed inset-x-4 bottom-4 z-[75] flex flex-col gap-2.5 sm:left-auto sm:right-6 sm:bottom-6 sm:w-96" aria-live="polite">
        <AnimatePresence>{toasts.map((t) => <Toast key={t.id} item={t} />)}</AnimatePresence>
      </ul>
      <Modal
        open={Boolean(dialog)}
        role="alertdialog"
        size="sm:max-w-md"
        closeOnBackdrop
        onClose={() => dialog?.settle(false)}
        title={shown?.title}
        icon={AlertTriangle}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => dialog?.settle(false)}>{shown?.cancelLabel || 'Cancel'}</button>
            <button type="button" data-confirm className={`btn ${shown?.tone === 'danger' ? 'btn-danger' : 'btn-primary'}`} onClick={() => dialog?.settle(true)}>{shown?.confirmLabel || 'Confirm'}</button>
          </>
        }
      >
        <p className="px-5 py-5 text-muted-foreground sm:px-7">{shown?.text}</p>
      </Modal>
    </>
  );
}
