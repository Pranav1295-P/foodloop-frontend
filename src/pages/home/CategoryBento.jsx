import Reveal from '../../components/motion/Reveal.jsx';
import SplitText from '../../components/motion/SplitText.jsx';
import TiltCard from '../../components/motion/TiltCard.jsx';
import FadeImage from '../../components/ui/FadeImage.jsx';
import heroFood from '../../assets/hero-food.jpg';

// Each tile frames the matching crate in the same photograph.
const TILES = [
  { span: 'lg:col-span-7', x: 24, y: 100, zoom: 2 },
  { span: 'lg:col-span-5', x: 2, y: 40, zoom: 2 },
  { span: 'lg:col-span-5', x: 52, y: 32, zoom: 1.9 },
  { span: 'lg:col-span-7', x: 100, y: 30, zoom: 2 }
];

export default function CategoryBento({ categories }) {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-24 sm:px-6 md:pt-36">
      <div className="grid gap-5 lg:grid-cols-12 lg:items-end">
        <h2 className="display text-[clamp(2.4rem,6vw,4.8rem)] lg:col-span-8"><SplitText inView parts={['Food Categories We Handle']} /></h2>
        <Reveal delay={0.1} className="lg:col-span-4"><p className="text-muted-foreground sm:text-lg">Properly categorized and packaged according to temperature and shelf requirements.</p></Reveal>
      </div>

      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-12">
        {categories.map((cat, i) => {
          const Icon = cat.icon;
          const tile = TILES[i];
          return (
            <Reveal key={cat.title} delay={(i % 2) * 0.12} className={tile.span}>
              <TiltCard max={4} className="border-heat card group h-full overflow-hidden">
                <div className="relative h-56 overflow-hidden rounded-t-[1.7rem] sm:h-64">
                  <div className="h-full w-full transition-transform duration-[1.2s] ease-[var(--ease-out)] group-hover:scale-[1.08]">
                    <FadeImage src={heroFood} alt="" className="absolute inset-0" loading="lazy" imgClassName="absolute" style={{ width: `${tile.zoom * 100}%`, height: `${tile.zoom * 100}%`, maxWidth: 'none', objectFit: 'cover', left: `${-(tile.zoom - 1) * tile.x}%`, top: `${-(tile.zoom - 1) * tile.y}%` }} />
                  </div>
                  <span className="badge absolute left-5 top-5 bg-ink/85 text-on-ink backdrop-blur">{cat.tag}</span>
                </div>
                <div className="flex items-start gap-4 p-6">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary transition-transform duration-500 ease-[var(--ease-spring)] group-hover:-rotate-12 group-hover:scale-110"><Icon className="size-6" /></span>
                  <div>
                    <h3 className="heading text-2xl">{cat.title}</h3>
                    <p className="mt-1.5 text-muted-foreground">{cat.desc}</p>
                  </div>
                </div>
              </TiltCard>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
