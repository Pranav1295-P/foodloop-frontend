import { useState, useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  HandHeart,
  PackageSearch,
  Truck,
  ShieldCheck,
  Utensils,
  Wheat,
  Apple,
  Box,
  ChevronDown,
  Sparkles,
  Award,
  Clock,
  ArrowRight,
  MapPin,
  CheckCircle2,
  Plus
} from 'lucide-react';
import heroFood from '../assets/hero-food.jpg';
import API from '../services/api';
import { StatusBadge, ExpiryBadge } from '../components/StatusBadge';
import { formatDate, formatTimeRemaining } from '../utils/format';

function Home() {
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  })();

  const isSignedIn = Boolean(localStorage.getItem('token') && user?.role);
  const userRole = (user?.role || '').toUpperCase();
  const isDonor = userRole === 'DONOR' || userRole === 'PROVIDER';
  const isReceiver = userRole === 'RECEIVER' || userRole === 'NGO';

  const [openFaq, setOpenFaq] = useState(null);
  const [topFood, setTopFood] = useState([]);
  const [loadingTopFood, setLoadingTopFood] = useState(false);

  // Fetch real-time available food for preview on Home if logged in
  useEffect(() => {
    if (!isSignedIn) return;
    let ignore = false;
    API.get('/food')
      .then((res) => {
        if (!ignore && res.data.food) {
          setTopFood(res.data.food.slice(0, 3));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!ignore) setLoadingTopFood(false);
      });
    return () => {
      ignore = true;
    };
  }, [isSignedIn]);

  // Admins bypass Home to go directly to the Admin Dashboard
  if (isSignedIn && userRole === 'ADMIN') {
    return <Navigate to="/admin-dashboard" replace />;
  }

  const steps = [
    {
      num: '01',
      icon: HandHeart,
      title: 'Providers Post Surplus',
      text: 'Restaurants, hotels, and grocers list excess meals in under 60 seconds with photos, quantity, and pickup times.'
    },
    {
      num: '02',
      icon: PackageSearch,
      title: 'Verified NGOs Claim',
      text: 'Local shelters and nonprofits browse real-time available donations and claim portions tailored to their community needs.'
    },
    {
      num: '03',
      icon: Truck,
      title: 'Track & Distribute',
      text: 'Follow live pickup status from confirmation to doorstep handoff with verified transparency and zero paperwork.'
    }
  ];

  const categories = [
    {
      icon: Utensils,
      title: 'Cooked Meals',
      desc: 'Nutritious buffet trays, prepared dinners, and cafeteria dishes ready for immediate consumption.',
      tag: 'Immediate Service'
    },
    {
      icon: Wheat,
      title: 'Bakery & Bread',
      desc: 'Daily artisan loaves, rolls, bagels, and pastries from premium local bakeries.',
      tag: 'Daily Fresh'
    },
    {
      icon: Apple,
      title: 'Produce & Fruits',
      desc: 'Crisp seasonal fruits, vegetables, and greens rescued from markets and distributors.',
      tag: 'High Nutritional Value'
    },
    {
      icon: Box,
      title: 'Packaged & Pantry',
      desc: 'Canned staples, cereals, grains, dairy, and juices with sealed commercial packaging.',
      tag: 'Extended Shelf Life'
    }
  ];

  const faqs = [
    {
      q: 'How quickly does food need to be picked up?',
      a: 'Food listings specify an exact pickup deadline (usually within 2 to 24 hours of preparation). NGOs are notified instantly and claim food within their rapid-transit window.'
    },
    {
      q: 'Who can register as a Receiver?',
      a: 'Registered nonprofits, community kitchens, food banks, and charitable organizations with verified food distribution capabilities can register and claim surplus.'
    },
    {
      q: 'Are food donors protected by liability laws?',
      a: 'Yes. Food donation is protected under Good Samaritan food donation legislation provided standard safety and hygiene requirements are met.'
    },
    {
      q: 'How does FoodLoop ensure food safety?',
      a: 'Donors are required to disclose preparation times, storage temperatures (refrigerated, frozen, or ambient), and allergen details before listing.'
    }
  ];

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-hero border-b">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:py-24">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-3.5 py-1 text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {isSignedIn
                  ? `Welcome back, ${user.name || (isDonor ? 'Food Provider' : 'NGO Partner')}`
                  : 'Less waste. More meals.'}
              </span>
            </div>

            <h1 className="mt-4 font-display text-4xl font-extrabold leading-tight text-foreground md:text-6xl">
              Turn surplus food into <span className="text-primary">shared meals</span>.
            </h1>

            <p className="mt-4 max-w-lg text-lg text-muted-foreground leading-relaxed">
              {isReceiver
                ? 'Your organization is connected to local kitchens and grocers. Browse real-time surplus food and schedule pickups.'
                : isDonor
                ? 'Share excess prepared meals and grocery stock with verified nonprofits. Track verified community impact.'
                : 'FoodLoop connects verified food providers with local NGOs so wholesome food feeds people instead of filling landfills.'}
            </p>

            {/* Contextual Action Buttons */}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              {isReceiver ? (
                <>
                  <Link to="/ngo" className="btn-primary">
                    <PackageSearch className="h-4 w-4" />
                    <span>Browse Available Food</span>
                  </Link>
                  <Link to="/tracking" className="btn-secondary">
                    <Truck className="h-4 w-4" />
                    <span>Track My Deliveries</span>
                  </Link>
                </>
              ) : isDonor ? (
                <>
                  <Link to="/provider" className="btn-primary">
                    <Plus className="h-4 w-4" />
                    <span>Post New Donation</span>
                  </Link>
                  <Link to="/provider" className="btn-secondary">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Review Claim Requests</span>
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/auth?role=donor" className="btn-primary">
                    <HandHeart className="h-4 w-4 shrink-0" />
                    <span>Donate Food</span>
                  </Link>
                  <Link to="/auth?role=receiver" className="btn-secondary">
                    <PackageSearch className="h-4 w-4 shrink-0" />
                    <span>View Available Food</span>
                  </Link>
                </>
              )}
            </div>

            {/* Micro Trust Stats */}
            <div className="mt-8 flex items-center gap-6 border-t border-border pt-6 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-primary" />
                <span>100% Verified Partners</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-primary" />
                <span>Real-time Dispatch Alerts</span>
              </div>
            </div>
          </div>

          {/* Hero Visual Card with High-Res Image */}
          <div className="relative">
            <img
              src={heroFood}
              alt="Crates of fresh bread, vegetables and fruit ready for donation"
              width={1280}
              height={960}
              className="w-full rounded-3xl object-cover shadow-lift border"
            />
            <div className="absolute -bottom-4 -left-4 hidden sm:flex items-center gap-3 rounded-2xl border bg-card/95 p-4 shadow-xl backdrop-blur-md">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-primary-foreground font-bold shadow-xs">
                ✓
              </div>
              <div>
                <p className="font-display text-sm font-bold text-foreground">Zero Waste Community</p>
                <p className="text-xs text-muted-foreground">Verified pickups happening daily</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Signed-in Live Available Food Feed Preview (If logged in as Receiver or Guest) */}
      {isSignedIn && isReceiver && (
        <section className="bg-muted/30 py-12 border-b">
          <div className="mx-auto max-w-6xl px-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-widest text-primary">Live Feed</span>
                <h2 className="mt-1 font-display text-2xl font-bold text-foreground">Urgent Food Available for Pickup</h2>
                <p className="text-xs text-muted-foreground">Nearby surplus ready to be claimed by your organization.</p>
              </div>
              <Link to="/ngo" className="btn-secondary text-xs">
                <span>View All Listings</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {loadingTopFood ? (
                <div className="col-span-full py-8 text-center text-xs text-muted-foreground">Loading active donations...</div>
              ) : topFood.length > 0 ? (
                topFood.map((item) => {
                  const timeInfo = formatTimeRemaining(item.expiry_at);
                  return (
                    <article
                      key={item.food_id}
                      className="flex flex-col justify-between rounded-2xl border bg-card p-5 shadow-card transition-all hover:shadow-lift"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display text-base font-bold text-foreground leading-snug">{item.food_name}</h3>
                          <StatusBadge status={item.status} />
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                          <p className="font-display text-sm font-extrabold text-primary">
                            {item.available_quantity || item.quantity_available} {item.unit}
                          </p>
                          <ExpiryBadge timeInfo={timeInfo} />
                        </div>
                        <div className="mt-3 space-y-1 text-xs text-muted-foreground border-t pt-2">
                          <p className="flex items-start gap-1.5">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary mt-0.5" />
                            <span className="font-medium text-foreground">{item.location}</span>
                          </p>
                          <p className="flex items-center gap-1.5">
                            <Clock className="h-3 w-3 shrink-0 text-muted-foreground" />
                            <span>Expires {formatDate(item.expiry_at)}</span>
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 border-t pt-3">
                        <Link to="/ngo" className="btn-primary w-full text-xs">
                          Claim This Donation
                        </Link>
                      </div>
                    </article>
                  );
                })
              ) : (
                <div className="col-span-full rounded-2xl border border-dashed bg-card p-8 text-center text-xs text-muted-foreground">
                  No active donations right now. Check back soon or visit the full available feed.
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* How it Works Section */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:py-24">
        <div className="text-center">
          <span className="text-xs font-semibold uppercase tracking-widest text-primary">Simple & Transparent</span>
          <h2 className="mt-2 font-display text-3xl font-bold text-foreground md:text-4xl">How FoodLoop Works</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            A frictionless, 3-step loop that turns would-be wasted food into hot meals for those who need them most.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="relative flex flex-col justify-between rounded-3xl border border-border/80 bg-card p-8 shadow-card transition-all duration-300 hover:shadow-lift hover:-translate-y-1"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary-soft text-primary shadow-xs">
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 font-mono text-xs font-bold text-primary">
                      Step {step.num}
                    </span>
                  </div>
                  <h3 className="mt-6 font-display text-xl font-bold text-foreground">{step.title}</h3>
                  <p className="mt-2.5 text-sm text-muted-foreground leading-relaxed">{step.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Categories We Rescue */}
      <section className="bg-muted/40 py-16 md:py-24 border-y">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-primary">Diversity of Surplus</span>
              <h2 className="mt-2 font-display text-3xl font-bold text-foreground">Food Categories We Handle</h2>
              <p className="mt-2 text-sm text-muted-foreground">Properly categorized and packaged according to temperature and shelf requirements.</p>
            </div>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((cat) => {
              const Icon = cat.icon;
              return (
                <div key={cat.title} className="rounded-2xl border bg-card p-6 shadow-card transition-all hover:shadow-lift">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary-soft text-primary">
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="mt-4 inline-block rounded-md bg-secondary px-2.5 py-0.5 text-xs font-semibold text-secondary-foreground">
                    {cat.tag}
                  </span>
                  <h3 className="mt-2 font-display text-lg font-bold text-foreground">{cat.title}</h3>
                  <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">{cat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="mx-auto max-w-4xl px-4 py-16 md:py-24">
        <div className="text-center">
          <span className="text-xs font-semibold uppercase tracking-widest text-primary">Got Questions?</span>
          <h2 className="mt-2 font-display text-3xl font-bold text-foreground">Frequently Asked Questions</h2>
          <p className="mt-2 text-sm text-muted-foreground">Everything you need to know about donating or claiming food.</p>
        </div>

        <div className="mt-10 space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.q} className="rounded-2xl border bg-card overflow-hidden shadow-card">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between p-5 text-left font-display text-base font-semibold text-foreground hover:bg-muted/30 transition-colors"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${isOpen ? 'rotate-180 text-primary' : 'text-muted-foreground'}`} />
                </button>
                {isOpen && (
                  <div className="border-t bg-muted/20 px-5 py-4 text-sm text-muted-foreground leading-relaxed">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="relative overflow-hidden rounded-3xl bg-primary p-8 md:p-14 text-primary-foreground shadow-lift">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold text-white">
              <Award className="h-3.5 w-3.5" />
              <span>Join 50+ Local Partners</span>
            </span>
            <h2 className="mt-4 font-display text-3xl font-extrabold leading-tight text-white md:text-5xl">
              Ready to eliminate food waste in your community?
            </h2>
            <p className="mt-4 text-base text-white/90 leading-relaxed">
              Whether you are a chef with surplus catering or an NGO feeding families, registration takes less than 2 minutes.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to={isSignedIn ? (isReceiver ? '/ngo' : '/provider') : '/auth'}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-7 py-3.5 text-base font-semibold text-primary shadow-sm hover:bg-white/90 transition-all hover:translate-x-0.5"
              >
                <span>{isSignedIn ? 'Go to Your Dashboard' : 'Get Started Now'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
