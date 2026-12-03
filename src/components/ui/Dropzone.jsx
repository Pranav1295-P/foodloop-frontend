import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ImagePlus, X } from 'lucide-react';

/* Drag-and-drop shell around a real file input. Dropped files are assigned to the
   input and go through the same onChange as picking a file does. */
export default function Dropzone({ id, accept, preview, onChange, onClear, label, hint }) {
  const input = useRef(null);
  const [over, setOver] = useState(false);

  const onDrop = (e) => {
    e.preventDefault();
    setOver(false);
    if (!e.dataTransfer.files.length) return;
    const one = new DataTransfer();
    one.items.add(e.dataTransfer.files[0]);
    input.current.files = one.files;
    input.current.dispatchEvent(new Event('change', { bubbles: true }));
  };

  return (
    <div className="space-y-1.5">
      <span className="label">{label}</span>
      <motion.label
        htmlFor={id}
        animate={{ scale: over ? 1.02 : 1 }}
        onDragEnter={(e) => { e.preventDefault(); setOver(true); }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        data-cursor={preview ? undefined : 'Drop'}
        className={`relative flex min-h-32 items-center justify-center overflow-hidden rounded-[1.125rem] border-2 border-dashed p-4 text-center transition-colors focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/20 ${over ? 'border-primary bg-primary-soft' : 'border-input bg-muted/50 hover:border-primary/60'}`}
      >
        <input ref={input} id={id} type="file" accept={accept} onChange={onChange} className="sr-only" />
        <AnimatePresence mode="wait" initial={false}>
          {preview ? (
            <motion.img key="img" src={preview} alt="Food photo preview" initial={{ clipPath: 'circle(0% at 50% 50%)' }} animate={{ clipPath: 'circle(80% at 50% 50%)' }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }} className="max-h-48 rounded-xl object-cover" />
          ) : (
            <motion.span key="ask" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-2">
              <motion.span animate={{ y: over ? -6 : 0 }} className="grid size-11 place-items-center rounded-2xl bg-card text-primary shadow-xs"><ImagePlus className="size-5" /></motion.span>
              <span className="text-sm font-semibold text-foreground">{over ? 'Drop the photo' : 'Drag a photo here, or choose one'}</span>
              <span className="hint">{hint}</span>
            </motion.span>
          )}
        </AnimatePresence>
        {preview && (
          <button
            type="button"
            aria-label="Remove photo"
            onClick={(e) => {
              e.preventDefault();
              input.current.value = '';
              onClear();
            }}
            className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-ink text-on-ink transition-transform hover:scale-110"
          >
            <X className="size-4" />
          </button>
        )}
      </motion.label>
    </div>
  );
}
