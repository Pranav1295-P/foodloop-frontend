import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, MapPin } from 'lucide-react';

// Address textarea paired with the map picker, shared by three forms.
export default function AddressField({ id, name, value, onChange, onPick, label, text, placeholder, confirmedText, tip, required }) {
  return (
    <div className="border-heat relative rounded-[1.125rem] border bg-muted/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <label htmlFor={id} className="label">{label}</label>
          <p className="hint">{text}</p>
        </div>
        <button type="button" onClick={onPick} className="btn btn-primary btn-sm"><MapPin /><span>Select on Map</span></button>
      </div>
      <textarea id={id} name={name} rows={2} value={value} onChange={onChange} placeholder={placeholder} required={required} className="control mt-3" />
      <AnimatePresence mode="wait" initial={false}>
        {value ? (
          <motion.div key="set" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="inline-flex items-center gap-1.5 font-semibold text-primary"><CheckCircle2 className="size-4 shrink-0" />{confirmedText}</span>
            <button type="button" onClick={onPick} className="link">Adjust Pin on Map</button>
          </motion.div>
        ) : (
          <motion.p key="tip" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="hint mt-2.5">{tip}</motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
