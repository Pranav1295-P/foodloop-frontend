import { useId, useState } from 'react';
import { Droplet, Globe2, Trash2 } from 'lucide-react';
import Counter from '../../components/motion/Counter.jsx';
import Reveal from '../../components/motion/Reveal.jsx';
import { impactFor } from '../../lib/impact';

const MAX = 500;

export default function ImpactEstimator() {
  const id = useId();
  const [meals, setMeals] = useState(60);
  const impact = impactFor(meals);
  const results = [
    { icon: Globe2, label: 'CO₂ averted', value: impact.co2AvoidedKg, unit: 'kg' },
    { icon: Droplet, label: 'Water conserved', value: impact.waterSavedL, unit: 'L' },
    { icon: Trash2, label: 'Landfill diverted', value: impact.landfillDivertedKg, unit: 'kg' }
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 md:pt-36">
      <Reveal>
        <div className="border-heat is-on glass grid gap-8 overflow-hidden p-6 sm:p-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <h2 className="heading text-3xl sm:text-4xl">What would your surplus save?</h2>
            <p className="mt-3 text-muted-foreground">Slide to the number of meals your kitchen could pass on. Estimates use the same factors as our Impact page.</p>
            <div className="mt-10">
              <label htmlFor={id} className="flex items-baseline gap-2"><span className="display tnum text-7xl">{meals}</span><span className="heading text-xl text-muted-foreground">meals</span></label>
              <input id={id} type="range" min="5" max={MAX} step="5" value={meals} onChange={(e) => setMeals(Number(e.target.value))} data-cursor="Drag" className="range mt-5" style={{ '--fill': `${((meals - 5) / (MAX - 5)) * 100}%` }} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7" aria-live="off">
            {results.map(({ icon: Icon, label, value, unit }, i) => (
              <div key={label} className={`flex min-h-44 flex-col justify-between rounded-[1.5rem] p-6 ${i === 0 ? 'bg-ink text-on-ink' : i === 1 ? 'bg-pistachio text-ink' : 'bg-saffron text-ink'}`}>
                <span className="flex items-center gap-2 text-sm font-semibold"><Icon className="size-4" />{label}</span>
                <p className="display text-[clamp(2.2rem,3.6vw,3.2rem)]"><Counter value={value} /><span className="heading ml-1.5 text-lg opacity-70">{unit}</span></p>
              </div>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
