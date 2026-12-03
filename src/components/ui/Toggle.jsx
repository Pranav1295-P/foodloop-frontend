import { motion } from 'motion/react';

// A real checkbox drawn as a neumorphic switch.
export default function Toggle({ checked, onChange, title, text, icon: Icon }) {
  return (
    <label className="group flex cursor-pointer items-center gap-4 rounded-[1.125rem] p-4 transition-colors hover:bg-muted/70">
      {Icon && <span className={`grid size-11 shrink-0 place-items-center rounded-2xl transition-colors duration-300 ${checked ? 'bg-primary-soft text-primary' : 'bg-muted text-muted-foreground'}`}><Icon className="size-5" /></span>}
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-foreground">{title}</span>
        <span className="block text-sm text-muted-foreground">{text}</span>
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={onChange} className="peer sr-only" />
      <span aria-hidden="true" className={`well relative flex h-8 w-14 shrink-0 items-center rounded-full px-1 transition-colors duration-300 peer-focus-visible:outline-[2.5px] peer-focus-visible:outline-offset-3 peer-focus-visible:outline-ring ${checked ? 'justify-end' : 'justify-start'}`} style={checked ? { background: 'linear-gradient(100deg, var(--saffron), var(--leaf))' } : undefined}>
        <motion.span layout transition={{ type: 'spring', stiffness: 520, damping: 30 }} className="grid size-6 place-items-center rounded-full bg-white" style={{ boxShadow: 'var(--knob-shadow)' }}>
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="#0a7448" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <motion.path d="M3.5 8.5l3 3 6-7" initial={false} animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }} transition={{ duration: 0.25 }} />
          </svg>
        </motion.span>
      </span>
    </label>
  );
}
