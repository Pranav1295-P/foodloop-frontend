import { AnimatePresence, motion } from 'motion/react';

// Label + control + animated error line, wired together for assistive tech.
export default function Field({ label, htmlFor, hint, error, icon: Icon, className = '', children }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && <label htmlFor={htmlFor} className="label">{label}</label>}
      {Icon ? (
        <div className="group relative">
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 size-[1.1rem] -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
          {children}
        </div>
      ) : children}
      {hint && !error && <p className="hint">{hint}</p>}
      <AnimatePresence initial={false}>
        {error && (
          <motion.p
            id={htmlFor ? `${htmlFor}-error` : undefined}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden text-sm font-medium text-destructive"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
