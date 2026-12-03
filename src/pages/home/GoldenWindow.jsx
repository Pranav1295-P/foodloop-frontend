import { Timer, ShieldCheck, Zap, FileCheck2 } from 'lucide-react';
import heroFood from '../../assets/hero-food.jpg';
import CompareSlider from '../../components/ui/CompareSlider.jsx';
import FadeImage from '../../components/ui/FadeImage.jsx';
import Reveal from '../../components/motion/Reveal.jsx';
import SplitText from '../../components/motion/SplitText.jsx';

const FACTS = [
  { icon: Zap, big: 'Under 60 seconds', text: 'to list surplus with photos, quantity and pickup times' },
  { icon: Timer, big: '2 to 24 hours', text: 'the usual window between preparation and pickup' },
  { icon: ShieldCheck, big: '100% verified', text: 'providers and NGO partners on both ends of the loop' },
  { icon: FileCheck2, big: 'Zero paperwork', text: 'from confirmation through to doorstep handoff' }
];

export default function GoldenWindow() {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 md:pt-36">
      <div className="max-w-3xl">
        <h2 className="display text-[clamp(2.4rem,6vw,4.8rem)]"><SplitText inView parts={['Same food.', { text: 'Different ending.', className: 'text-heat pr-[0.04em]' }]} /></h2>
        <Reveal delay={0.1}><p className="mt-5 text-muted-foreground sm:text-lg">Surplus only has a few good hours. Drag the handle to see what closing the loop changes.</p></Reveal>
      </div>
      <Reveal className="mt-10" y={50}>
        <CompareSlider
          label="Compare surplus without and with FoodLoop"
          beforeLabel="Without the loop"
          afterLabel="Back in the loop"
          before={<FadeImage src={heroFood} alt="The same crates drained of colour" className="h-full w-full" loading="lazy" style={{ filter: 'grayscale(1) sepia(.35) contrast(.92) brightness(.62)' }} />}
          after={<FadeImage src={heroFood} alt="Crates of fresh produce ready to be shared" className="h-full w-full" loading="lazy" style={{ filter: 'saturate(1.12)' }} />}
        />
      </Reveal>
      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {FACTS.map(({ icon: Icon, big, text }, i) => (
          <Reveal key={big} delay={i * 0.08}>
            <div className="glass group h-full p-6">
              <Icon className="size-6 text-primary transition-transform duration-500 ease-[var(--ease-spring)] group-hover:-translate-y-1 group-hover:scale-125" />
              <p className="heading mt-8 text-2xl">{big}</p>
              <p className="mt-1.5 text-muted-foreground">{text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
