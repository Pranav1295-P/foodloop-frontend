import { useState, useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  HandHeart,
  PackageSearch,
  Truck,
  Utensils,
  Wheat,
  Apple,
  Box,
  ArrowRight,
  ArrowUpRight
} from 'lucide-react';
import API from '../services/api';
import Accordion from '../components/ui/Accordion.jsx';
import { CardSkeletons } from '../components/ui/Skeleton.jsx';
import Magnetic from '../components/motion/Magnetic.jsx';
import Marquee from '../components/motion/Marquee.jsx';
import Reveal from '../components/motion/Reveal.jsx';
import SplitText from '../components/motion/SplitText.jsx';
import Hero from './home/Hero.jsx';
import HowItWorks from './home/HowItWorks.jsx';
import CategoryBento from './home/CategoryBento.jsx';
import GoldenWindow from './home/GoldenWindow.jsx';
import ImpactEstimator from './home/ImpactEstimator.jsx';
import LiveFeedCard from './home/LiveFeedCard.jsx';
import ClosingCta from './home/ClosingCta.jsx';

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
  const [loadingTopFood, setLoadingTopFood] = useState(isSignedIn);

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
      <Hero user={user} isSignedIn={isSignedIn} isDonor={isDonor} isReceiver={isReceiver} />

      <Marquee items={['Less waste', 'More meals', 'Cooked meals', 'Bakery & bread', 'Produce & fruits', 'Packaged & pantry']} className="bg-pistachio py-5 text-ink" />

      {isSignedIn && isReceiver && (
        <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 md:pt-28">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <Reveal>
              <p className="badge bg-destructive-soft text-destructive"><span className="live-dot" />Live feed</p>
              <h2 className="heading mt-4 text-3xl md:text-5xl">Urgent Food Available for Pickup</h2>
              <p className="mt-3 text-muted-foreground">Nearby surplus ready to be claimed by your organization.</p>
            </Reveal>
            <Magnetic><Link to="/ngo" className="btn btn-secondary">View All Listings<ArrowRight /></Link></Magnetic>
          </div>
          <div className="mt-10">
            {loadingTopFood ? (
              <CardSkeletons count={3} image={false} />
            ) : topFood.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {topFood.map((item, i) => <LiveFeedCard key={item.food_id} item={item} index={i} />)}
              </div>
            ) : (
              <p className="card dots px-6 py-14 text-center text-muted-foreground">No active donations right now. Check back soon or visit the full available feed.</p>
            )}
          </div>
        </section>
      )}

      <HowItWorks steps={steps} />
      <CategoryBento categories={categories} />
      <GoldenWindow />
      <ImpactEstimator />

      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 md:py-32 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-32">
            <h2 className="display text-[clamp(2.4rem,5vw,4rem)]"><SplitText inView parts={['Frequently Asked Questions']} /></h2>
            <Reveal delay={0.15}><p className="mt-5 text-muted-foreground sm:text-lg">Everything you need to know about donating or claiming food.</p></Reveal>
            {!isSignedIn && (
              <Reveal delay={0.25} className="mt-7"><Magnetic><Link to="/auth" className="btn btn-secondary">Create an account<ArrowUpRight /></Link></Magnetic></Reveal>
            )}
          </div>
        </div>
        <Reveal className="lg:col-span-8"><Accordion items={faqs} open={openFaq} onToggle={setOpenFaq} /></Reveal>
      </section>

      <ClosingCta isSignedIn={isSignedIn} isReceiver={isReceiver} />
    </div>
  );
}

export default Home;
