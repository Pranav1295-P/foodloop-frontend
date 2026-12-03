import { useId } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Plus } from 'lucide-react';

export default function Accordion({ items, open, onToggle }) {
  const id = useId();
  return (
    <div className="divide-y border-y">
      {items.map((item, i) => {
        const on = open === i;
        return (
          <div key={item.q} className="relative">
            <motion.span aria-hidden="true" className="absolute inset-x-0 -top-px h-0.5 origin-left" style={{ background: 'var(--heat)' }} initial={false} animate={{ scaleX: on ? 1 : 0 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }} />
            <h3>
              <button
                type="button"
                id={`${id}-q${i}`}
                aria-expanded={on}
                aria-controls={`${id}-a${i}`}
                onClick={() => onToggle(on ? null : i)}
                className="group flex w-full items-center justify-between gap-6 py-6 text-left"
              >
                <span className={`heading text-lg transition-all duration-500 sm:text-2xl ${on ? 'translate-x-2 text-primary' : 'text-foreground group-hover:translate-x-2'}`}>{item.q}</span>
                <motion.span animate={{ rotate: on ? 135 : 0 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} className={`grid size-11 shrink-0 place-items-center rounded-full transition-colors duration-300 ${on ? 'bg-ink text-pistachio' : 'bg-card text-foreground shadow-xs group-hover:bg-pistachio group-hover:text-ink'}`}>
                  <Plus className="size-5" aria-hidden="true" />
                </motion.span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {on && (
                <motion.div
                  id={`${id}-a${i}`}
                  role="region"
                  aria-labelledby={`${id}-q${i}`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <p className="max-w-2xl pb-7 pl-2 text-muted-foreground sm:text-lg">{item.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
