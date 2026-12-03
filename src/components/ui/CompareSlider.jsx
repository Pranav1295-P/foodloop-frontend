import { useRef, useState } from 'react';
import { motion, useMotionTemplate, useSpring, useTransform } from 'motion/react';
import { MoveHorizontal } from 'lucide-react';

// Before/after comparison driven by a real range input, so keys work too.
export default function CompareSlider({ before, after, beforeLabel, afterLabel, label }) {
  const [value, setValue] = useState(52);
  const box = useRef(null);
  const x = useSpring(52, { stiffness: 420, damping: 40 });
  const clip = useMotionTemplate`inset(0 0 0 ${x}%)`;
  const left = useTransform(x, (v) => `${v}%`);
  const update = (v) => { setValue(v); x.set(v); };

  return (
    <div ref={box} data-cursor="Drag" className="group relative aspect-[4/3] w-full select-none overflow-hidden rounded-[2rem] shadow-lift sm:aspect-[16/9]">
      <div className="absolute inset-0">{before}</div>
      <motion.div className="absolute inset-0" style={{ clipPath: clip }}>{after}</motion.div>
      <span className="badge absolute bottom-4 left-4 bg-ink/85 text-on-ink backdrop-blur">{beforeLabel}</span>
      <span className="badge absolute bottom-4 right-4 bg-pistachio text-ink">{afterLabel}</span>
      <motion.div aria-hidden="true" style={{ left }} className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white">
        <span className="absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-lift transition-transform duration-300 group-hover:scale-110 group-focus-within:ring-4 group-focus-within:ring-pistachio"><MoveHorizontal className="size-5" /></span>
      </motion.div>
      <input type="range" min="0" max="100" value={value} aria-label={label} onChange={(e) => update(Number(e.target.value))} className="absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0" />
    </div>
  );
}
