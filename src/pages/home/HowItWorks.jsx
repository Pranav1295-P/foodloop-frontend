import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import Reveal from '../../components/motion/Reveal.jsx';
import SplitText from '../../components/motion/SplitText.jsx';
import { useMediaQuery } from '../../hooks/useMediaQuery';

const HEAT = ['var(--ember)', 'var(--saffron)', 'var(--leaf)'];

function Panel({ step, i, className = '' }) {
  const Icon = step.icon;
  return (
    <article className={`relative flex flex-col justify-between overflow-hidden rounded-[2.25rem] border border-white/10 bg-ink-raised p-8 text-on-ink sm:p-10 ${className}`}>
      <span aria-hidden="true" className="morph absolute -bottom-20 -right-16 size-56 sm:-bottom-24 sm:-right-20 sm:size-80 opacity-90" style={{ background: HEAT[i], animationDelay: `${i * -4}s` }} />
      <span aria-hidden="true" className="display absolute bottom-5 right-7 text-[5.5rem] sm:text-[9rem] leading-none text-ink">{step.num}</span>
      <div className="flex items-center gap-4">
        <span className="grid size-16 place-items-center rounded-3xl bg-ink text-pistachio"><Icon className="size-7" /></span>
        <span className="badge bg-white/10 text-on-ink">Step {step.num}</span>
      </div>
      <div className="relative mt-16 max-w-md pb-36 sm:pb-32">
        <h3 className="heading text-3xl sm:text-4xl">{step.title}</h3>
        <p className="mt-4 text-on-ink-muted sm:text-lg">{step.text}</p>
      </div>
    </article>
  );
}

function Intro() {
  return (
    <>
      <h2 className="display text-[clamp(2.6rem,6vw,5.2rem)]"><SplitText inView parts={['How FoodLoop Works']} /></h2>
      <Reveal delay={0.15}><p className="mt-5 max-w-xl text-on-ink-muted sm:text-lg">A frictionless, 3-step loop that turns would-be wasted food into hot meals for those who need them most.</p></Reveal>
    </>
  );
}

// Desktop: a pinned track that scrolls sideways, with the thread drawing itself.
function Horizontal({ steps }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 26, restDelta: 0.0005 });
  const x = useTransform(p, [0.06, 0.94], ['0%', '-58%']);

  return (
    <section ref={ref} className="on-ink relative mt-24 h-[300vh] rounded-t-[2.5rem] bg-ink text-on-ink">
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden pt-20">
        <div className="mx-auto w-full max-w-7xl px-6"><Intro /></div>
        <div className="relative mt-10">
          <svg aria-hidden="true" viewBox="0 0 2400 300" preserveAspectRatio="none" className="absolute inset-x-0 top-1/2 h-52 w-full -translate-y-1/2" fill="none">
            <defs><linearGradient id="thread" x1="0" x2="1"><stop stopColor="#ff6b3d" /><stop offset=".4" stopColor="#ffb42e" /><stop offset=".7" stopColor="#c9e56a" /><stop offset="1" stopColor="#2cc07a" /></linearGradient></defs>
            <motion.path d="M0 150C300 20 500 280 800 150S1300 20 1600 150s500 130 800 0" stroke="url(#thread)" strokeWidth="5" strokeLinecap="round" style={{ pathLength: p }} />
          </svg>
          <motion.div style={{ x }} className="flex w-max gap-7 pl-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] pr-24">
            {steps.map((s, i) => <Panel key={s.num} step={s} i={i} className="h-[min(56vh,30rem)] w-[min(64vw,47rem)]" />)}
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export default function HowItWorks({ steps }) {
  const wide = useMediaQuery('(min-width: 1024px) and (min-height: 700px)');
  const reduced = useReducedMotion();
  if (wide && !reduced) return <Horizontal steps={steps} />;
  return (
    <section className="on-ink mt-20 rounded-[2.5rem] bg-ink px-4 py-20 text-on-ink sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Intro />
        <div className="mt-10 space-y-5">
          {steps.map((s, i) => <div key={s.num} className="sticky" style={{ top: `${5.5 + i * 0.9}rem` }}><Panel step={s} i={i} /></div>)}
        </div>
      </div>
    </section>
  );
}
