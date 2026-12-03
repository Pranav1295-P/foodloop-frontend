import { Link } from 'react-router-dom';
import { Leaf, Heart, ShieldCheck } from 'lucide-react';

function Footer() {
  return (
    <footer className="mt-20 border-t bg-card text-card-foreground">
      <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
        <div className="grid gap-10 md:grid-cols-4">
          {/* Brand & Mission */}
          <div className="space-y-4 md:col-span-1">
            <Link to="/" className="inline-flex items-center gap-2 font-display text-xl font-bold text-foreground">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-xs">
                <Leaf className="h-4 w-4" />
              </span>
              FoodLoop
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Bridging the gap between surplus food and communities in need. Transparent, rapid, and community-driven.
            </p>
            <div className="flex items-center gap-2 text-xs font-medium text-primary">
              <ShieldCheck className="h-4 w-4" />
              <span>Certified Safe Food Handling Protocol</span>
            </div>
          </div>

          {/* Column 1: Food Providers */}
          <div className="space-y-3">
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-foreground">For Providers</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link to="/provider" className="hover:text-primary transition-colors">
                  Provider Dashboard
                </Link>
              </li>
              <li>
                <Link to="/auth" className="hover:text-primary transition-colors">
                  List Surplus Food
                </Link>
              </li>
              <li>
                <span className="cursor-default text-muted-foreground/80 hover:text-foreground transition-colors">
                  Hygiene Guidelines
                </span>
              </li>
              <li>
                <span className="cursor-default text-muted-foreground/80 hover:text-foreground transition-colors">
                  CSR & Tax Benefits
                </span>
              </li>
            </ul>
          </div>

          {/* Column 2: NGOs & Receivers */}
          <div className="space-y-3">
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-foreground">For NGOs</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link to="/ngo" className="hover:text-primary transition-colors">
                  Available Food Feed
                </Link>
              </li>
              <li>
                <Link to="/tracking" className="hover:text-primary transition-colors">
                  Live Delivery Tracking
                </Link>
              </li>
              <li>
                <Link to="/analytics" className="hover:text-primary transition-colors">
                  Impact Reports
                </Link>
              </li>
              <li>
                <span className="cursor-default text-muted-foreground/80 hover:text-foreground transition-colors">
                  Volunteer Logistics
                </span>
              </li>
            </ul>
          </div>

          {/* Column 3: Platform & Community */}
          <div className="space-y-3">
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-foreground">Community</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link to="/analytics" className="hover:text-primary transition-colors">
                  Public Impact Counter
                </Link>
              </li>
              <li>
                <Link to="/admin-dashboard" className="hover:text-primary transition-colors">
                  Administrator Portal
                </Link>
              </li>
              <li>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <span className="h-2 w-2 rounded-full bg-primary animate-ping" />
                  Live Platform Operational
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t pt-8 text-xs text-muted-foreground sm:flex-row">
          <p>© 2026 FoodLoop. Zero Food Waste Initiative.</p>
          <p className="flex items-center gap-1">
            Built with <Heart className="h-3.5 w-3.5 text-destructive fill-destructive" /> for a sustainable future.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
