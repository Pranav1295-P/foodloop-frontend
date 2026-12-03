import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { CheckCircle2, Clock, HandHeart, PackageSearch, Plus, ShieldCheck, Truck } from 'lucide-react';
import heroFood from '../../assets/hero-food.jpg';
import LoopField from '../../components/motion/LoopField.jsx';
import Magnetic from '../../components/motion/Magnetic.jsx';
import SplitText from '../../components/motion/SplitText.jsx';
import { useMediaQuery } from '../../hooks/useMediaQuery';

const EASE = [0.16, 1, 0.3, 1];
const rise = (delay) => ({ initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, delay, ease: EASE } });

export default function Hero({ user, isSignedIn, isDonor, isReceiver }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const wide = useMediaQuery('(min-width: 1024px)');
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const copyY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [0, 130]);
  const copyFade = useTransform(scrollYProgress, [0, 0.75], [1, 0]);
  const photoY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [0, -110]);

  const actions = isReceiver
    ? [{ to: '/ngo', icon: PackageSearch, label: 'Browse Available Food' }, { to: '/tracking', icon: Truck, label: 'Track My Deliveries' }]
    : isDonor
      ? [{ to: '/provider', icon: Plus, label: 'Post New Donation' }, { to: '/provider', icon: CheckCircle2, label: 'Review Claim Requests' }]
      : [{ to: '/auth?role=donor', icon: HandHeart, label: 'Donate Food' }, { to: '/auth?role=receiver', icon: PackageSearch, label: 'View Available Food' }];

  return (
    <section ref={ref} className="on-ink relative isolate overflow-hidden bg-ink text-on-ink">
      <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: 'radial-gradient(60vmax 50vmax at 78% 40%, #1b4436 0%, transparent 70%), radial-gradient(40vmax 30vmax at 8% 100%, #3a2414 0%, transparent 70%)' }} />
      <LoopField scrollOpen shift={wide ? 0.4 : 0} scale={wide ? 1.12 : 1.25} className="absolute inset-0 -z-10 h-full w-full max-lg:opacity-55" />

      <div className="mx-auto flex min-h-[100svh] max-w-7xl flex-col justify-center px-4 pb-28 pt-32 sm:px-6">
        <motion.div style={{ y: copyY, opacity: copyFade }} className="max-w-3xl">
          <motion.p {...rise(0.1)} className="badge border border-white/15 bg-white/5 !px-4 !py-1.5 text-on-ink backdrop-blur">
            <span className="live-dot text-saffron" />
            {isSignedIn ? `Welcome back, ${user.name || (isDonor ? 'Food Provider' : 'NGO Partner')}` : 'Less waste. More meals.'}
          </motion.p>

          <h1 className="display mt-6 text-[clamp(3rem,8.6vw,7.25rem)]">
            <SplitText delay={0.2} parts={['Turn surplus food into', { text: 'shared meals.', className: 'text-heat pr-[0.04em]' }]} />
          </h1>

          <motion.p {...rise(0.75)} className="mt-7 max-w-xl text-lg text-on-ink-muted sm:text-xl">
            {isReceiver
              ? 'Your organization is connected to local kitchens and grocers. Browse real-time surplus food and schedule pickups.'
              : isDonor
                ? 'Share excess prepared meals and grocery stock with verified nonprofits. Track verified community impact.'
                : 'FoodLoop connects verified food providers with local NGOs so wholesome food feeds people instead of filling landfills.'}
          </motion.p>

          <motion.div {...rise(0.9)} className="mt-9 flex flex-wrap items-center gap-3.5">
            {actions.map(({ to, icon: Icon, label }, i) => (
              <Magnetic key={label}><Link to={to} className={`btn btn-lg ${i === 0 ? 'btn-hot' : 'btn-outline-ink'}`}><Icon /><span>{label}</span></Link></Magnetic>
            ))}
          </motion.div>

          <motion.div {...rise(1.05)} className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-on-ink-muted">
            <p className="flex items-center gap-2"><ShieldCheck className="size-4 text-pistachio" />100% Verified Partners</p>
            <p className="flex items-center gap-2"><Clock className="size-4 text-pistachio" />Real-time Dispatch Alerts</p>
          </motion.div>
        </motion.div>
      </div>

      <motion.figure
        style={{ y: photoY }}
        initial={{ opacity: 0, x: 60, rotate: 8 }}
        animate={{ opacity: 1, x: 0, rotate: -3 }}
        transition={{ duration: 1.2, delay: 0.9, ease: EASE }}
        className="absolute bottom-12 right-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] hidden w-72 xl:block"
      >
        <div className="float-y overflow-hidden rounded-[1.75rem] border border-white/15 bg-ink-raised p-2.5 shadow-lift">
          <img src={heroFood} alt="Crates of fresh bread, vegetables and fruit ready for donation" width={1280} height={960} fetchPriority="high" className="aspect-[4/3] w-full rounded-[1.25rem] object-cover" />
          <figcaption className="flex items-center gap-3 px-2 pb-1.5 pt-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-pistachio text-ink"><CheckCircle2 className="size-5" /></span>
            <span><span className="block text-sm font-semibold">Zero Waste Community</span><span className="block text-sm text-on-ink-muted">Verified pickups happening daily</span></span>
          </figcaption>
        </div>
      </motion.figure>
    </section>
  );
}
