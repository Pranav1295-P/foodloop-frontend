import { useId, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Search } from 'lucide-react';

// Filters live on every keystroke, and offers matching suggestions to complete.
export default function SearchBox({ id, value, onChange, placeholder, label, suggestions = [] }) {
  const uid = useId();
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(-1);
  const open = focused && suggestions.length > 0;

  const pick = (s) => {
    onChange(s.text);
    setFocused(false);
    setActive(-1);
  };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown' && suggestions.length) { e.preventDefault(); setFocused(true); setActive((i) => (i + 1) % suggestions.length); }
    else if (e.key === 'ArrowUp' && open) { e.preventDefault(); setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1)); }
    else if (e.key === 'Enter' && open && active >= 0) { e.preventDefault(); pick(suggestions[active]); }
    else if (e.key === 'Escape' && open) { e.preventDefault(); setFocused(false); }
  };

  return (
    <div className="group relative">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 z-[1] size-[1.1rem] -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
      <input
        id={id}
        type="text"
        value={value}
        aria-label={label}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${uid}-list`}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${uid}-${active}` : undefined}
        onChange={(e) => { onChange(e.target.value); setFocused(true); setActive(-1); }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={onKeyDown}
        className="control !pl-11"
      />
      <AnimatePresence>
        {open && (
          <motion.ul id={`${uid}-list`} role="listbox" aria-label="Suggestions" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6, transition: { duration: 0.12 } }} className="card absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-2xl p-1.5 text-sm shadow-lift">
            {suggestions.map((s, i) => {
              const at = s.text.toLowerCase().indexOf(value.trim().toLowerCase());
              const end = at + value.trim().length;
              return (
                <li key={`${s.kind}-${s.text}`} id={`${uid}-${i}`} role="option" aria-selected={i === active} onPointerDown={(e) => e.preventDefault()} onPointerEnter={() => setActive(i)} onClick={() => pick(s)} className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 ${i === active ? 'bg-primary-soft' : ''}`}>
                  <span className="min-w-0 truncate">{at < 0 ? s.text : <>{s.text.slice(0, at)}<mark className="rounded bg-pistachio/70 text-inherit">{s.text.slice(at, end)}</mark>{s.text.slice(end)}</>}</span>
                  <span className="shrink-0 text-muted-foreground">{s.kind}</span>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
