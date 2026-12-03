import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Droplet, Globe2, Package, Share2, Sparkles, Trash2, TrendingUp, Truck } from 'lucide-react';
import API from '../services/api';
import { StatCard, EmptyState, ErrorAlert } from '../components/StatusBadge';
import Gauge from '../components/charts/Gauge.jsx';
import SplitBar from '../components/charts/SplitBar.jsx';
import Counter from '../components/motion/Counter.jsx';
import Reveal from '../components/motion/Reveal.jsx';
import TiltCard from '../components/motion/TiltCard.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { impactFor } from '../lib/impact';

function Analytics() {
  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [shareCopied, setShareCopied] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    available: 0,
    claimed: 0,
    delivered: 0,
    completionRate: 0
  });

  const isNgo = user?.role === 'RECEIVER';
  const isAdmin = user?.role === 'ADMIN';

  useEffect(() => {
    let ignore = false;
    const fetchAnalytics = async () => {
      setLoading(true);
      setError('');
      try {
        let nextStats;
        if (isAdmin) {
          const res = await API.get('/admin/dashboard/stats');
          const food = res.data.food || {};
          const requests = res.data.requests || {};
          const deliveries = res.data.donations || {};
          const totalRequests = Number(requests.totalRequests || 0);
          nextStats = {
            total: Number(food.totalFoodListings || 0),
            available: Number(food.availableFood || 0) + Number(food.partiallyReserved || 0),
            claimed: Number(requests.approvedRequests || 0),
            delivered: Number(deliveries.totalDonations || 0),
            completionRate: totalRequests ? Math.round((Number(requests.completedRequests || 0) / totalRequests) * 100) : 0
          };
        } else if (isNgo) {
          const res = await API.get('/food/my-requests');
          const requests = res.data.requests || [];
          const claimed = requests.filter((r) => r.request_status === 'APPROVED').length;
          const delivered = requests.filter((r) => r.request_status === 'COMPLETED').length;
          const completedRequests = claimed + delivered;
          nextStats = {
            total: requests.length,
            available: 0,
            claimed,
            delivered,
            completionRate: completedRequests ? Math.round((delivered / completedRequests) * 100) : 0
          };
        } else {
          const [foodRes, requestsRes] = await Promise.all([
            API.get('/food/mine'),
            API.get('/food/donor-requests')
          ]);
          const food = foodRes.data.food || [];
          const requests = requestsRes.data.requests || [];
          const claimed = requests.filter((r) => r.request_status === 'APPROVED').length;
          const delivered = requests.filter((r) => r.request_status === 'COMPLETED').length;
          const completedRequests = claimed + delivered;
          nextStats = {
            total: food.length,
            available: food.filter((f) => ['AVAILABLE', 'PARTIALLY_RESERVED'].includes(f.status)).length,
            claimed,
            delivered,
            completionRate: completedRequests ? Math.round((delivered / completedRequests) * 100) : 0
          };
        }

        if (!ignore) setStats(nextStats);
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || 'Failed to load impact analytics');
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    fetchAnalytics();
    return () => {
      ignore = true;
    };
  }, [user, isNgo, isAdmin]);

  // Derived Ecological Metrics
  const estimatedMeals = Math.max(stats.delivered * 15, stats.delivered > 0 ? stats.delivered : 0);
  const { co2AvoidedKg, waterSavedL, landfillDivertedKg } = impactFor(estimatedMeals);

  const handleShare = () => {
    const text = `I'm using FoodLoop to fight food waste! Together we've rescued over ${estimatedMeals || 20} meals and avoided ${co2AvoidedKg || 50}kg of CO2!`;
    navigator.clipboard?.writeText(text);
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2000);
  };

  const pipeline = [
    { label: isAdmin ? 'Approved requests' : 'Active claims', value: stats.claimed, color: 'var(--chart-2)' },
    { label: 'Delivered', value: stats.delivered, color: 'var(--chart-1)' },
    ...(isNgo ? [] : [{ label: 'Available now', value: stats.available, color: 'var(--chart-3)' }])
  ];

  const savings = [
    { icon: Globe2, label: 'CO₂ Averted', value: co2AvoidedKg, unit: 'kg', note: `Equivalent to avoiding ~${Math.round(co2AvoidedKg * 4)} km car travel.`, tone: 'bg-ink text-on-ink', sub: 'text-on-ink-muted' },
    { icon: Droplet, label: 'Water Conserved', value: waterSavedL, unit: 'L', note: 'Virtual water used in food agriculture & processing.', tone: 'bg-pistachio text-ink', sub: 'text-ink/80' },
    { icon: Trash2, label: 'Landfill Diverted', value: landfillDivertedKg, unit: 'kg', note: 'Organic waste prevented from generating methane gas.', tone: 'bg-saffron text-ink', sub: 'text-ink/80' }
  ];

  const badges = [
    { mark: '🌱', title: 'Green Pioneer', on: true, done: 'Active platform partner' },
    { mark: '🍽️', title: 'Meal Hero', on: stats.delivered >= 1, done: 'First meal rescued', todo: 'Deliver 1 donation' },
    { mark: '⚡', title: 'Rapid Courier', on: stats.delivered >= 5, done: '5+ Fast Turnarounds', todo: 'Deliver 5 donations' },
    { mark: '🌍', title: 'Zero Waste Titan', on: stats.delivered >= 10, done: '10+ Rescues', todo: 'Deliver 10 donations' }
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-32 sm:px-6 sm:pt-36">
      <PageHeader
        icon={Sparkles}
        eyebrow="Verified Environmental & Social Impact"
        title="Impact Analytics"
        text={
          isAdmin
            ? 'Real-time platform activity and carbon footprint reduction.'
            : isNgo
              ? 'Your organization’s food collection history and community reach.'
              : 'Surplus food diverted from landfill by your kitchen.'
        }
        actions={
          <button type="button" onClick={handleShare} className="btn btn-secondary">
            {shareCopied ? <CheckCircle2 className="text-primary" /> : <Share2 />}
            <span>{shareCopied ? 'Impact Copied!' : 'Share Impact'}</span>
          </button>
        }
      />

      <div className="mt-10">
        {loading ? (
          <div role="status" aria-label="Loading" className="space-y-5">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-40 !rounded-[1.75rem]" />)}</div>
            <Skeleton className="h-72 !rounded-[1.75rem]" />
          </div>
        ) : error ? (
          <ErrorAlert message={error} />
        ) : stats.total === 0 && stats.delivered === 0 ? (
          <EmptyState
            title="No activity recorded yet"
            text={
              isNgo
                ? 'Claim a donation from the Available page to start tracking your community meals.'
                : 'Post your first surplus donation to see live environmental savings.'
            }
          />
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Reveal><StatCard feature label={isAdmin ? 'Total listings' : isNgo ? 'Total claims' : 'Total posted'} value={stats.total} icon={Package} /></Reveal>
              <Reveal delay={0.06}><StatCard label={isAdmin ? 'Approved requests' : isNgo ? 'Active Claims' : 'Available now'} value={isNgo || isAdmin ? stats.claimed : stats.available} icon={Truck} /></Reveal>
              <Reveal delay={0.12}><StatCard label="Delivered" value={stats.delivered} icon={CheckCircle2} trend={stats.delivered > 0 ? 'Verified handoffs' : undefined} /></Reveal>
              <Reveal delay={0.18}><StatCard label="Fulfillment Rate" value={`${stats.completionRate}%`} icon={TrendingUp} /></Reveal>
            </div>

            <div className="grid gap-5 lg:grid-cols-12">
              <Reveal className="lg:col-span-7">
                <section className="card flex h-full flex-col items-center gap-6 p-6 sm:flex-row sm:p-8">
                  <Gauge value={stats.completionRate} label="fulfilled" />
                  <div>
                    <h3 className="heading text-2xl">Fulfillment Efficiency</h3>
                    <p className="mt-2 text-muted-foreground">Percentage of confirmed requests successfully picked up and distributed.</p>
                    <p className="mt-4 font-semibold">
                      {isAdmin
                        ? `${stats.delivered} out of all community requests completed.`
                        : `${stats.delivered} of ${stats.claimed + stats.delivered} approved claims delivered.`}
                    </p>
                  </div>
                </section>
              </Reveal>
              <Reveal delay={0.1} className="grid lg:col-span-5">
                <SplitBar title="Where things stand" total={pipeline.reduce((n, s) => n + s.value, 0)} totalLabel="in the loop" segments={pipeline} />
              </Reveal>
            </div>

            <section>
              <Reveal className="pt-6">
                <h3 className="heading text-2xl sm:text-3xl">Estimated Ecological Savings</h3>
                <p className="mt-1.5 text-muted-foreground">Calculated according to the Food and Agriculture Organization (FAO) emissions model.</p>
              </Reveal>
              <div className="mt-5 grid gap-5 sm:grid-cols-3">
                {savings.map(({ icon: Icon, label, value, unit, note, tone, sub }, i) => (
                  <Reveal key={label} delay={i * 0.1}>
                    <TiltCard className={`h-full overflow-hidden rounded-[1.75rem] p-7 ${tone}`}>
                      <p className="flex items-center gap-2 font-semibold"><Icon className="size-5" />{label}</p>
                      <p className="display mt-12 text-5xl">~<Counter value={value} /> <span className="heading text-xl opacity-70">{unit}</span></p>
                      <p className={`mt-3 text-sm ${sub}`}>{note}</p>
                    </TiltCard>
                  </Reveal>
                ))}
              </div>
            </section>

            <Reveal>
              <section className="card p-6 sm:p-8">
                <h3 className="heading text-2xl">Community Milestones</h3>
                <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                  {badges.map((b) => (
                    <motion.div key={b.title} whileHover={{ y: -6 }} className={`rounded-[1.5rem] border p-5 text-center transition-colors ${b.on ? 'border-transparent bg-primary-soft' : 'border-dashed bg-muted/50'}`}>
                      <motion.span aria-hidden="true" whileHover={{ rotate: [0, -14, 12, 0], scale: 1.2 }} className={`inline-block text-4xl ${b.on ? '' : 'opacity-40 grayscale'}`}>{b.mark}</motion.span>
                      <p className="heading mt-3 text-lg">{b.title}</p>
                      <p className="text-sm text-muted-foreground">{b.on ? b.done : b.todo}</p>
                    </motion.div>
                  ))}
                </div>
              </section>
            </Reveal>
          </div>
        )}
      </div>
    </div>
  );
}

export default Analytics;
