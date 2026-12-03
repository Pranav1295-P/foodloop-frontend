import { motion } from 'motion/react';

const EASE = [0.16, 1, 0.3, 1];

/* Masked word-by-word reveal. `parts` is a list of strings or
   { text, className } so one phrase can carry the gradient. */
export default function SplitText({ parts, delay = 0, inView = false, className = '' }) {
  const words = parts.flatMap((part) => {
    const p = typeof part === 'string' ? { text: part } : part;
    return p.text.split(' ').filter(Boolean).map((w) => ({ w, className: p.className || '' }));
  });
  const trigger = inView
    ? { whileInView: 'show', viewport: { once: true, margin: '0px 0px -10% 0px' } }
    : { animate: 'show' };

  return (
    <motion.span initial="hide" {...trigger} transition={{ staggerChildren: 0.06, delayChildren: delay }} className={`block ${className}`}>
      {words.map(({ w, className: cls }, i) => (
        <span key={`${w}-${i}`}>
          <span className="inline-block overflow-hidden pb-[0.14em] -mb-[0.14em] align-bottom">
            <motion.span
              className={`inline-block will-change-transform ${cls}`}
              variants={{ hide: { y: '115%', rotate: 5 }, show: { y: 0, rotate: 0, transition: { duration: 0.95, ease: EASE } } }}
            >
              {w}
            </motion.span>
          </span>
          {i < words.length - 1 && ' '}
        </span>
      ))}
    </motion.span>
  );
}
