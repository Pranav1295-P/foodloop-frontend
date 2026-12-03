import { Link } from 'react-router-dom';
import { ArrowUp, Heart, ShieldCheck } from 'lucide-react';
import Logo from './Logo.jsx';
import Magnetic from './motion/Magnetic.jsx';
import { scrollToTop } from '../lib/scroll';

const COLUMNS = [
  {
    title: 'For Providers',
    items: [
      { to: '/provider', label: 'Provider Dashboard' },
      { to: '/auth', label: 'List Surplus Food' },
      { label: 'Hygiene Guidelines' },
      { label: 'CSR & Tax Benefits' }
    ]
  },
  {
    title: 'For NGOs',
    items: [
      { to: '/ngo', label: 'Available Food Feed' },
      { to: '/tracking', label: 'Live Delivery Tracking' },
      { to: '/analytics', label: 'Impact Reports' },
      { label: 'Volunteer Logistics' }
    ]
  },
  {
    title: 'Community',
    items: [
      { to: '/analytics', label: 'Public Impact Counter' },
      { to: '/admin-dashboard', label: 'Administrator Portal' }
    ]
  }
];

function Footer() {
  return (
    <footer className="on-ink print-hide relative mt-24 overflow-hidden rounded-t-[2.5rem] bg-ink text-on-ink">
      <div className="mx-auto max-w-7xl px-5 pt-16 sm:px-6 md:pt-20">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="space-y-5 md:col-span-5">
            <Link to="/" className="group inline-flex items-center gap-2.5 rounded-full pr-2"><Logo className="size-10" /><span className="heading text-2xl">FoodLoop</span></Link>
            <p className="max-w-sm text-on-ink-muted">Bridging the gap between surplus food and communities in need. Transparent, rapid, and community-driven.</p>
            <p className="flex items-center gap-2 text-sm font-semibold text-pistachio"><ShieldCheck className="size-4" />Certified Safe Food Handling Protocol</p>
          </div>
          <div className="grid gap-10 sm:grid-cols-3 md:col-span-7">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <h4 className="heading text-lg">{col.title}</h4>
                <ul className="mt-4 space-y-3 text-on-ink-muted">
                  {col.items.map((i) => (
                    <li key={i.label} className="flex leading-6">
                      {i.to ? (
                        <Link to={i.to} className="group inline-flex items-center transition-colors hover:text-on-ink">
                          <span aria-hidden="true" className="mr-0 h-0.5 w-0 rounded-full bg-saffron transition-all duration-400 ease-[var(--ease-out)] group-hover:mr-2 group-hover:w-4" />
                          {i.label}
                        </Link>
                      ) : <span>{i.label}</span>}
                    </li>
                  ))}
                  {col.title === 'Community' && <li className="flex items-center gap-2.5 text-sm font-semibold text-leaf"><span className="live-dot" />Live Platform Operational</li>}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-14 flex flex-col items-center justify-between gap-5 border-t border-white/10 py-6 text-sm text-on-ink-muted sm:flex-row">
          <p>© 2026 FoodLoop. Zero Food Waste Initiative.</p>
          <p className="flex items-center gap-1.5">Built with <Heart className="size-4 fill-ember text-ember" aria-label="love" /> for a sustainable future.</p>
          <Magnetic><button type="button" onClick={() => scrollToTop()} className="btn btn-outline-ink btn-sm"><ArrowUp />Back to top</button></Magnetic>
        </div>
      </div>
      <p aria-hidden="true" className="display pointer-events-none select-none text-center text-[21vw] leading-[0.72] text-white/[0.04]">FoodLoop</p>
    </footer>
  );
}

export default Footer;
