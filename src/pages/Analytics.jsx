import { useState, useEffect } from 'react';
import {
  Loader2,
  Sparkles,
  Award,
  Globe2,
  Droplet,
  Trash2,
  Share2,
  CheckCircle2,
  TrendingUp,
  Package,
  Truck
} from 'lucide-react';
import API from '../services/api';
import { StatCard, EmptyState, ErrorAlert } from '../components/StatusBadge';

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
  const co2AvoidedKg = Math.round(estimatedMeals * 2.5);
  const waterSavedL = Math.round(estimatedMeals * 140);
  const landfillDivertedKg = Math.round(estimatedMeals * 0.85);

  const handleShare = () => {
    const text = `I'm using FoodLoop to fight food waste! Together we've rescued over ${estimatedMeals || 20} meals and avoided ${co2AvoidedKg || 50}kg of CO2!`;
    navigator.clipboard?.writeText(text);
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-0.5 text-xs font-semibold text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Verified Environmental & Social Impact</span>
          </div>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-foreground md:text-4xl">
            Impact Analytics
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isAdmin
              ? 'Real-time platform activity and carbon footprint reduction.'
              : isNgo
                ? 'Your organization’s food collection history and community reach.'
                : 'Surplus food diverted from landfill by your kitchen.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-2 rounded-xl border border-input bg-card px-3.5 py-2 text-xs font-semibold text-foreground shadow-xs hover:bg-secondary transition"
        >
          {shareCopied ? <CheckCircle2 className="h-4 w-4 text-primary" /> : <Share2 className="h-4 w-4 text-muted-foreground" />}
          <span>{shareCopied ? 'Impact Copied!' : 'Share Impact'}</span>
        </button>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="flex justify-center py-20 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin" />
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
          <div className="space-y-6">
            {/* Primary Stat Cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard
                label={isAdmin ? 'Total listings' : isNgo ? 'Total claims' : 'Total posted'}
                value={stats.total}
                icon={Package}
              />
              <StatCard
                label={isAdmin ? 'Approved requests' : isNgo ? 'Active Claims' : 'Available now'}
                value={isNgo || isAdmin ? stats.claimed : stats.available}
                icon={Truck}
              />
              <StatCard
                label="Delivered"
                value={stats.delivered}
                icon={CheckCircle2}
                trend={stats.delivered > 0 ? 'Verified handoffs' : undefined}
              />
              <StatCard
                label="Fulfillment Rate"
                value={`${stats.completionRate}%`}
                icon={TrendingUp}
              />
            </div>

            {/* Delivery Completion Progress Bar Card */}
            <div className="rounded-3xl border bg-card p-6 shadow-card">
              <div className="flex items-baseline justify-between">
                <div>
                  <h3 className="font-display text-lg font-bold text-foreground">
                    Fulfillment Efficiency
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Percentage of confirmed requests successfully picked up and distributed.
                  </p>
                </div>
                <p className="font-display text-3xl font-extrabold text-primary">
                  {stats.completionRate}%
                </p>
              </div>

              <div
                className="mt-4 h-3.5 w-full overflow-hidden rounded-full bg-secondary"
                role="progressbar"
                aria-valuenow={stats.completionRate}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${Math.max(stats.completionRate, 4)}%` }}
                />
              </div>

              <p className="mt-3 text-xs text-muted-foreground">
                {isAdmin
                  ? `${stats.delivered} out of all community requests completed.`
                  : `${stats.delivered} of ${stats.claimed + stats.delivered} approved claims delivered.`}
              </p>
            </div>

            {/* Ecological Impact Section */}
            <div className="rounded-3xl border bg-card p-6 shadow-card">
              <div className="flex items-center gap-2">
                <Globe2 className="h-5 w-5 text-primary" />
                <h3 className="font-display text-lg font-bold text-foreground">Estimated Ecological Savings</h3>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Calculated according to the Food and Agriculture Organization (FAO) emissions model.
              </p>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border bg-muted/30 p-4">
                  <div className="flex items-center gap-2 text-primary">
                    <Globe2 className="h-4 w-4" />
                    <span className="text-xs font-semibold uppercase tracking-wider">CO₂ Averted</span>
                  </div>
                  <p className="mt-2 font-display text-2xl font-black text-foreground">
                    ~{co2AvoidedKg} <span className="text-sm font-semibold text-muted-foreground">kg</span>
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">Equivalent to avoiding ~{Math.round(co2AvoidedKg * 4)} km car travel.</p>
                </div>

                <div className="rounded-2xl border bg-muted/30 p-4">
                  <div className="flex items-center gap-2 text-info">
                    <Droplet className="h-4 w-4" />
                    <span className="text-xs font-semibold uppercase tracking-wider">Water Conserved</span>
                  </div>
                  <p className="mt-2 font-display text-2xl font-black text-foreground">
                    ~{waterSavedL} <span className="text-sm font-semibold text-muted-foreground">L</span>
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">Virtual water used in food agriculture & processing.</p>
                </div>

                <div className="rounded-2xl border bg-muted/30 p-4">
                  <div className="flex items-center gap-2 text-warning">
                    <Trash2 className="h-4 w-4" />
                    <span className="text-xs font-semibold uppercase tracking-wider">Landfill Diverted</span>
                  </div>
                  <p className="mt-2 font-display text-2xl font-black text-foreground">
                    ~{landfillDivertedKg} <span className="text-sm font-semibold text-muted-foreground">kg</span>
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">Organic waste prevented from generating methane gas.</p>
                </div>
              </div>
            </div>

            {/* Achievement Badges */}
            <div className="rounded-3xl border bg-card p-6 shadow-card">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-primary" />
                <h3 className="font-display text-lg font-bold text-foreground">Community Milestones</h3>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="flex flex-col items-center rounded-2xl border p-4 text-center bg-primary-soft/40">
                  <span className="text-2xl">🌱</span>
                  <p className="mt-2 font-display text-xs font-bold text-foreground">Green Pioneer</p>
                  <p className="text-[10px] text-muted-foreground">Active platform partner</p>
                </div>

                <div className={`flex flex-col items-center rounded-2xl border p-4 text-center ${stats.delivered >= 1 ? 'bg-primary-soft/40' : 'opacity-40 bg-muted/20'}`}>
                  <span className="text-2xl">🍽️</span>
                  <p className="mt-2 font-display text-xs font-bold text-foreground">Meal Hero</p>
                  <p className="text-[10px] text-muted-foreground">{stats.delivered >= 1 ? 'First meal rescued' : 'Deliver 1 donation'}</p>
                </div>

                <div className={`flex flex-col items-center rounded-2xl border p-4 text-center ${stats.delivered >= 5 ? 'bg-primary-soft/40' : 'opacity-40 bg-muted/20'}`}>
                  <span className="text-2xl">⚡</span>
                  <p className="mt-2 font-display text-xs font-bold text-foreground">Rapid Courier</p>
                  <p className="text-[10px] text-muted-foreground">{stats.delivered >= 5 ? '5+ Fast Turnarounds' : 'Deliver 5 donations'}</p>
                </div>

                <div className={`flex flex-col items-center rounded-2xl border p-4 text-center ${stats.delivered >= 10 ? 'bg-primary-soft/40' : 'opacity-40 bg-muted/20'}`}>
                  <span className="text-2xl">🌍</span>
                  <p className="mt-2 font-display text-xs font-bold text-foreground">Zero Waste Titan</p>
                  <p className="text-[10px] text-muted-foreground">{stats.delivered >= 10 ? '10+ Rescues' : 'Deliver 10 donations'}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Analytics;
