import { useId } from 'react';
import { motion } from 'motion/react';

// Segmented control in a neumorphic well; the active pill glides between tabs.
export default function Tabs({ items, value, onChange, label, full = false, className = '' }) {
  const id = useId();
  return (
    <div role="group" aria-label={label} className={`well no-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-full p-1.5 ${full ? 'w-full' : 'w-fit'} ${className}`}>
      {items.map(({ id: key, label: text, icon: Icon }) => {
        const on = key === value;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(key)}
            className={`relative inline-flex min-h-9 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${full ? 'flex-1' : ''} ${on ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            {on && <motion.span layoutId={`${id}-pill`} className="absolute inset-0 rounded-full bg-card" style={{ boxShadow: 'var(--knob-shadow)' }} transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <span className="relative z-[1] inline-flex items-center gap-2">{Icon && <Icon className="size-4" />}{text}</span>
          </button>
        );
      })}
    </div>
  );
}
