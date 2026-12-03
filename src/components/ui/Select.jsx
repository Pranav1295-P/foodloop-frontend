import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';

/* Animated listbox following the ARIA "select-only combobox" pattern: focus stays
   on the trigger, arrows/Home/End/type-ahead move, Enter or Space picks, Esc closes.
   onChange receives { target: { name, value } } so it drops into native handlers. */
export default function Select({ id, name, value, onChange, options, className = '', label, disabled }) {
  const uid = useId();
  const trigger = useRef(null);
  const list = useRef(null);
  const typed = useRef({ text: '', at: 0 });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [box, setBox] = useState(null);

  const index = options.findIndex((o) => String(o.value) === String(value));
  const current = options[index];

  const show = () => {
    if (disabled) return;
    setActive(Math.max(index, 0));
    setOpen(true);
  };
  const choose = (i) => {
    const next = options[i];
    setOpen(false);
    if (next && String(next.value) !== String(value)) onChange({ target: { name, value: next.value } });
  };

  useLayoutEffect(() => {
    if (!open) return undefined;
    const place = () => {
      const r = trigger.current.getBoundingClientRect();
      const below = window.innerHeight - r.bottom - 16;
      const above = r.top - 16;
      const up = below < 220 && above > below;
      const width = Math.max(r.width, 180);
      setBox({
        left: Math.min(r.left, window.innerWidth - width - 8),
        width,
        maxHeight: Math.min(300, up ? above : below),
        ...(up ? { bottom: window.innerHeight - r.top + 8 } : { top: r.bottom + 8 }),
        up
      });
    };
    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => {
      if (!trigger.current?.contains(e.target) && !list.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const onKeyDown = (e) => {
    const { key } = e;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) { e.preventDefault(); show(); }
      return;
    }
    const last = options.length - 1;
    if (key === 'Escape') { e.preventDefault(); e.stopPropagation(); setOpen(false); }
    else if (key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(last, i + 1)); }
    else if (key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (key === 'Home') { e.preventDefault(); setActive(0); }
    else if (key === 'End') { e.preventDefault(); setActive(last); }
    else if (key === 'Enter' || key === ' ') { e.preventDefault(); choose(active); }
    else if (key === 'Tab') choose(active);
    else if (key.length === 1) {
      const now = Date.now();
      typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : '') + key.toLowerCase(), at: now };
      const hit = options.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.text));
      if (hit >= 0) setActive(hit);
    }
  };

  return (
    <>
      <button
        ref={trigger}
        id={id}
        type="button"
        data-select
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${uid}-list`}
        aria-activedescendant={open ? `${uid}-${active}` : undefined}
        aria-label={label}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        className={`control flex items-center justify-between gap-2 text-left ${className}`}
      >
        <span className="truncate">{current?.label ?? 'Select'}</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ type: 'spring', stiffness: 320, damping: 22 }} className="shrink-0 text-muted-foreground"><ChevronDown className="size-4" /></motion.span>
      </button>
      {createPortal(
        <AnimatePresence>
          {open && box && (
            <motion.ul
              ref={list}
              id={`${uid}-list`}
              role="listbox"
              aria-label={label}
              data-lenis-prevent
              initial={{ opacity: 0, y: box.up ? 8 : -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.12 } }}
              transition={{ type: 'spring', stiffness: 440, damping: 32 }}
              style={{ position: 'fixed', left: box.left, top: box.top, bottom: box.bottom, width: box.width, maxHeight: box.maxHeight, transformOrigin: box.up ? 'bottom' : 'top' }}
              className="card z-[72] overflow-y-auto overscroll-contain rounded-2xl p-1.5 text-sm shadow-lift"
            >
              {options.map((o, i) => (
                <li
                  key={o.value}
                  id={`${uid}-${i}`}
                  role="option"
                  aria-selected={i === index}
                  onPointerEnter={() => setActive(i)}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => choose(i)}
                  className={`relative flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors ${i === active ? 'bg-primary-soft text-primary' : ''} ${i === index ? 'font-semibold' : ''}`}
                >
                  <span className="min-w-0 break-words">{o.label}</span>
                  {i === index && <Check className="size-4 shrink-0" />}
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
