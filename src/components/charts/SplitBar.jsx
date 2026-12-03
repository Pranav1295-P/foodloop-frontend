import { useRef, useState } from 'react';
import { motion, useInView } from 'motion/react';

/* Segmented bar with a legend that doubles as the value table. Colours follow the
   entity (fixed slots), segments keep a 2px surface gap, hover links bar and row. */
export default function SplitBar({ title, total, totalLabel, segments }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, margin: '0px 0px -10% 0px' });
  const [hover, setHover] = useState(null);
  const sum = segments.reduce((n, s) => n + s.value, 0);

  return (
    <section ref={ref} className="card flex flex-col p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="heading text-lg">{title}</h3>
        <p className="text-sm text-muted-foreground"><strong className="heading tnum mr-1 text-2xl text-foreground">{total.toLocaleString()}</strong>{totalLabel}</p>
      </div>
      <div className="mt-5 flex h-6 gap-0.5 overflow-hidden rounded-[4px]" style={sum ? undefined : { background: 'var(--chart-track)' }} aria-hidden="true">
        {sum > 0 && segments.filter((s) => s.value > 0).map((s) => (
          <motion.div
            key={s.label}
            title={`${s.label}: ${s.value.toLocaleString()}`}
            onPointerEnter={() => setHover(s.label)}
            onPointerLeave={() => setHover(null)}
            initial={{ flexGrow: 0 }}
            animate={{ flexGrow: seen ? s.value : 0, opacity: hover && hover !== s.label ? 0.3 : 1 }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], opacity: { duration: 0.2 } }}
            style={{ background: s.color, flexBasis: 0, minWidth: 4 }}
          />
        ))}
      </div>
      <table className="mt-5 w-full text-sm">
        <caption className="sr-only">{title}</caption>
        <tbody>
          {segments.map((s) => (
            <tr key={s.label} onPointerEnter={() => setHover(s.label)} onPointerLeave={() => setHover(null)} className={`transition-opacity ${hover && hover !== s.label ? 'opacity-45' : ''}`}>
              <th scope="row" className="py-1.5 text-left font-medium text-foreground"><span aria-hidden="true" className="mr-2.5 inline-block size-3 rounded-[3px] align-[-1px]" style={{ background: s.color }} />{s.label}</th>
              <td className="tnum py-1.5 text-right font-semibold">{s.value.toLocaleString()}</td>
              <td className="tnum w-16 py-1.5 text-right text-muted-foreground">{sum ? `${Math.round((s.value / sum) * 100)}%` : '0%'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
