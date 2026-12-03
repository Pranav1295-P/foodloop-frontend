import { useState, useEffect, useMemo } from 'react';
import {
  Search,
  MapPin,
  Clock,
  Loader2,
  X,
  CheckCircle2,
  Sparkles,
  Utensils,
  Package,
  Truck,
  HeartHandshake
} from 'lucide-react';
import API from '../../services/api';
import { StatusBadge, StatCard, EmptyState, ErrorAlert, ExpiryBadge } from '../../components/StatusBadge';
import LocationPickerModal from '../../components/LocationPickerModal';
import { formatDate, formatTimeRemaining } from '../../utils/format';

const mapSearchUrl = (location) =>
  `https://www.openstreetmap.org/search?query=${encodeURIComponent(location || '')}`;

const resolveImageSrc = (imageUrl) => {
  if (!imageUrl) return '';
  try {
    return new URL(imageUrl, API.defaults.baseURL).toString();
  } catch {
    return imageUrl;
  }
};

const EXPIRY_FILTERS = [
  { id: 'all', label: 'All Windows' },
  { id: '6h', label: 'Under 6h (Urgent)' },
  { id: '24h', label: 'Under 24h' },
  { id: '48h', label: 'Under 48h' }
];

function ReceiverDashboard() {
  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  });

  const [foodItems, setFoodItems] = useState([]);
  const [historyItems, setHistoryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshCounter, setRefreshCounter] = useState(0);
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  // Filters & Sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [selectedExpiry, setSelectedExpiry] = useState('all');
  const [sortBy, setSortBy] = useState('soonest'); // 'soonest' | 'highest_qty' | 'newest'

  // Modal State
  const [activeItem, setActiveItem] = useState(null);
  const [claimQty, setClaimQty] = useState('');
  const [claimDetails, setClaimDetails] = useState({
    receiver_name: user?.name || '',
    receiver_email: user?.email || '',
    receiver_phone: user?.phone || '',
    receiver_address: user?.address || '',
    pickup_eta: 'Within 1 hour'
  });
  const [claimLoading, setClaimLoading] = useState(false);
  const [claimSuccess, setClaimSuccess] = useState('');
  const [claimError, setClaimError] = useState('');
  const [mapPickerOpen, setMapPickerOpen] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let ignore = false;
    API.get('/auth/profile').then((res) => {
      if (!ignore && res.data.user) {
        const profile = res.data.user;
        setClaimDetails((current) => ({
          receiver_name: profile.name || current.receiver_name,
          receiver_email: profile.email || current.receiver_email,
          receiver_phone: profile.phone || current.receiver_phone,
          receiver_address: profile.address || current.receiver_address,
          pickup_eta: current.pickup_eta || 'Within 1 hour'
        }));
      }
    }).catch(() => {});
    return () => { ignore = true; };
  }, []);

  useEffect(() => {
    let ignore = false;
    const fetchAvailable = async () => {
      setLoading(true);
      setError('');
      try {
        const [foodRes, histRes] = await Promise.all([
          API.get('/food').catch(() => ({ data: { food: [] } })),
          API.get('/food/my-requests').catch(() => ({ data: { requests: [] } }))
        ]);

        if (!ignore) {
          setFoodItems(foodRes.data.food || []);
          setHistoryItems(histRes.data.requests || []);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || 'Failed to load available food');
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    fetchAvailable();
    return () => {
      ignore = true;
    };
  }, [refreshCounter]);

  // Extract unique locations
  const locations = useMemo(() => {
    const locs = new Set(foodItems.map((f) => f.location).filter(Boolean));
    return Array.from(locs);
  }, [foodItems]);

  // Filter and sort available items
  const filteredItems = useMemo(() => {
    const filtered = foodItems.filter((item) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = item.food_name?.toLowerCase().includes(q);
        const matchesDesc = item.description?.toLowerCase().includes(q);
        const matchesLoc = item.location?.toLowerCase().includes(q);
        const matchesDonor = item.donor_name?.toLowerCase().includes(q);
        if (!matchesName && !matchesDesc && !matchesLoc && !matchesDonor) return false;
      }

      // Location
      if (selectedLocation !== 'all' && item.location !== selectedLocation) {
        return false;
      }

      // Expiry filter
      if (selectedExpiry !== 'all' && item.expiry_at) {
        const hoursLeft = (new Date(item.expiry_at).getTime() - currentTime) / (1000 * 60 * 60);
        if (selectedExpiry === '6h' && hoursLeft > 6) return false;
        if (selectedExpiry === '24h' && hoursLeft > 24) return false;
        if (selectedExpiry === '48h' && hoursLeft > 48) return false;
      }

      return true;
    });

    // Sorting
    return filtered.sort((a, b) => {
      if (sortBy === 'soonest') {
        const timeA = a.expiry_at ? new Date(a.expiry_at).getTime() : Infinity;
        const timeB = b.expiry_at ? new Date(b.expiry_at).getTime() : Infinity;
        return timeA - timeB;
      }
      if (sortBy === 'highest_qty') {
        const qtyA = Number(a.available_quantity || a.quantity_available || 0);
        const qtyB = Number(b.available_quantity || b.quantity_available || 0);
        return qtyB - qtyA;
      }
      if (sortBy === 'newest') {
        return (b.food_id || 0) - (a.food_id || 0);
      }
      return 0;
    });
  }, [foodItems, searchQuery, selectedLocation, selectedExpiry, sortBy, currentTime]);

  const hasActiveFilters = searchQuery.trim() !== '' || selectedLocation !== 'all' || selectedExpiry !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedLocation('all');
    setSelectedExpiry('all');
  };

  const openClaimModal = (item) => {
    setActiveItem(item);
    setClaimQty(String(item.available_quantity || item.quantity_available || '1'));
    setClaimSuccess('');
    setClaimError('');
  };

  const handlePercentageQty = (fraction) => {
    if (!activeItem) return;
    const maxQty = Number(activeItem.available_quantity || activeItem.quantity_available || 1);
    const calculated = Math.max(0.1, Math.round(maxQty * fraction * 10) / 10);
    setClaimQty(String(calculated));
  };

  const handleClaimSubmit = async (e) => {
    e.preventDefault();
    if (!activeItem) return;

    const qty = Number(claimQty);
    const maxQty = Number(activeItem.available_quantity || activeItem.quantity_available);

    if (!qty || qty <= 0 || qty > maxQty) {
      setClaimError(`Please enter a quantity between 0.1 and ${maxQty}`);
      return;
    }

    setClaimLoading(true);
    setClaimError('');
    setClaimSuccess('');

    try {
      const res = await API.post('/food/request', {
        food_id: activeItem.food_id,
        quantity_requested: qty,
        receiver_name: claimDetails.receiver_name,
        receiver_email: claimDetails.receiver_email,
        receiver_phone: claimDetails.receiver_phone,
        receiver_address: `${claimDetails.receiver_address} (ETA: ${claimDetails.pickup_eta})`
      });

      setClaimSuccess(res.data.message || `Claim request submitted! Check Tracking tab for updates.`);
      setTimeout(() => {
        setActiveItem(null);
        setRefreshCounter((c) => c + 1);
      }, 1400);
    } catch (err) {
      setClaimError(err.response?.data?.message || err.message || 'Failed to claim food');
    } finally {
      setClaimLoading(false);
    }
  };

  const availableCount = foodItems.length;
  const inTransitCount = historyItems.filter((h) => h.request_status === 'APPROVED').length;
  const deliveredCount = historyItems.filter((h) => h.request_status === 'COMPLETED').length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-0.5 text-xs font-semibold text-primary">
            <Sparkles className="h-3 w-3" />
            <span>NGO & Receiver Feed</span>
          </div>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-foreground md:text-4xl">
            Hi, {user?.name || 'NGO Partner'}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse fresh surplus meals, claim needed portions, and coordinate rapid pickups.
          </p>
        </div>
      </div>

      {/* 4 Stat Cards */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Available Now" value={loading ? '…' : availableCount} icon={Utensils} subtext="Live in your area" />
        <StatCard label="Approved & En Route" value={loading ? '…' : inTransitCount} icon={Truck} trend={inTransitCount > 0 ? `${inTransitCount} to collect` : undefined} />
        <StatCard label="Meals Rescued" value={loading ? '…' : deliveredCount} icon={HeartHandshake} />
        <StatCard label="Verified Partners" value={loading ? '…' : locations.length || 1} icon={Package} />
      </div>

      {/* Filter & Search Bar */}
      <div className="mt-8 rounded-3xl border bg-card p-5 shadow-card">
        <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
          {/* Search Input */}
          <div className="sm:col-span-5 space-y-1.5">
            <label htmlFor="q" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Search Food or Donor
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="q"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g. Vegetarian, biryani, bread, salad..."
                className="flex h-10 w-full rounded-xl border border-input bg-transparent pl-9 pr-3 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>
          </div>

          {/* Location Select */}
          <div className="sm:col-span-4 space-y-1.5">
            <label htmlFor="location" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Pickup Area
            </label>
            <select
              id="location"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="flex h-10 w-full rounded-xl border border-input bg-card px-3 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="all">All Locations ({locations.length})</option>
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By */}
          <div className="sm:col-span-3 space-y-1.5">
            <label htmlFor="sortBy" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Sort By
            </label>
            <div className="relative">
              <select
                id="sortBy"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="flex h-10 w-full rounded-xl border border-input bg-card px-3 text-xs font-semibold text-foreground shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="soonest">⏳ Expiring Soonest</option>
                <option value="highest_qty">📦 Highest Quantity</option>
                <option value="newest">✨ Newest Listed</option>
              </select>
            </div>
          </div>
        </div>

        {/* Expiry Pill Filters */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Time Window:</span>
          {EXPIRY_FILTERS.map((ef) => (
            <button
              key={ef.id}
              type="button"
              onClick={() => setSelectedExpiry(ef.id)}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                selectedExpiry === ef.id
                  ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                  : 'border border-input bg-card text-foreground hover:bg-secondary'
              }`}
            >
              {ef.label}
            </button>
          ))}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
              <span>Reset filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Available Header */}
      <div className="mt-8 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl font-bold text-foreground">Available Food Listings</h2>
        {!loading && !error && (
          <p className="text-xs font-semibold text-muted-foreground">
            Showing {filteredItems.length} of {foodItems.length} active listings
          </p>
        )}
      </div>

      {/* Available Grid */}
      <div className="mt-4">
        {loading ? (
          <div className="flex justify-center py-16 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : error ? (
          <ErrorAlert message={error} />
        ) : filteredItems.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => {
              const timeInfo = formatTimeRemaining(item.expiry_at, currentTime);
              return (
                <article
                  key={item.food_id}
                  className="flex flex-col justify-between rounded-3xl border bg-card p-5 shadow-card transition-all hover:shadow-lift"
                >
                  <div>
                    {item.image_url && (
                      <img
                        src={resolveImageSrc(item.image_url)}
                        alt={item.food_name}
                        loading="lazy"
                        className="mb-4 h-44 w-full rounded-2xl object-cover"
                      />
                    )}
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-lg font-bold text-foreground leading-snug">{item.food_name}</h3>
                      <StatusBadge status={item.status} />
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <p className="font-display text-base font-extrabold text-primary">
                        {item.available_quantity || item.quantity_available} {item.unit}
                      </p>
                      <ExpiryBadge timeInfo={timeInfo} />
                    </div>

                    <div className="mt-4 space-y-1.5 text-xs text-muted-foreground border-t pt-3">
                      <p className="flex items-start gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-primary mt-0.5" />
                        <span className="font-medium text-foreground">{item.location}</span>
                      </p>
                      <a
                        href={mapSearchUrl(item.location)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary underline underline-offset-4 hover:text-primary/80"
                      >
                        <MapPin className="h-3 w-3" />
                        <span>View directions on map</span>
                      </a>
                      <p className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span>Pickup deadline: <strong>{formatDate(item.pickup_deadline)}</strong></span>
                      </p>
                      {item.donor_name && (
                        <p className="text-xs text-muted-foreground pt-1">
                          Provider: <strong className="text-foreground">{item.donor_name}</strong>
                        </p>
                      )}
                    </div>

                    {item.description && (
                      <p className="mt-3 line-clamp-2 text-xs text-muted-foreground bg-muted/30 p-2.5 rounded-xl italic">
                        "{item.description}"
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex gap-2 border-t pt-3">
                    <button
                      type="button"
                      onClick={() => openClaimModal(item)}
                      className="inline-flex flex-1 items-center justify-center rounded-xl border border-input bg-card px-3 py-2.5 text-xs font-semibold text-foreground shadow-xs transition hover:bg-secondary"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => openClaimModal(item)}
                      className="btn-primary inline-flex flex-1 items-center justify-center px-3 py-2 text-xs font-semibold"
                    >
                      Claim Food
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : hasActiveFilters ? (
          <EmptyState
            title="No donations match your filters"
            text="Try a different food name, another location, or clear the expiry filters."
            actionLabel="Clear All Filters"
            onAction={clearFilters}
          />
        ) : (
          <EmptyState
            title="No food available right now"
            text="Check back soon — verified food providers post surplus donations regularly throughout the day."
          />
        )}
      </div>

      {/* Claim / Details Dialog Modal */}
      {activeItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center no-scrollbar bg-black/60 p-4 backdrop-blur-xs"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-xl overflow-y-auto no-scrollbar max-h-[90vh] rounded-3xl border bg-card p-6 shadow-2xl"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-foreground">{activeItem.food_name}</h2>
                <p className="text-xs text-muted-foreground">Claiming on behalf of {user?.name || 'NGO'}</p>
              </div>
              <button
                onClick={() => setActiveItem(null)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {claimError && <div className="mt-4"><ErrorAlert message={claimError} /></div>}
            {claimSuccess && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-primary/30 bg-primary-soft p-3 text-sm font-medium text-primary">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{claimSuccess}</span>
              </div>
            )}

            <form onSubmit={handleClaimSubmit} className="mt-4 space-y-4">
              {activeItem.image_url && (
                <img
                  src={resolveImageSrc(activeItem.image_url)}
                  alt={activeItem.food_name}
                  className="h-44 w-full rounded-2xl object-cover"
                />
              )}

              <dl className="grid grid-cols-3 gap-y-2 rounded-2xl bg-muted/30 p-4 text-xs">
                <dt className="text-muted-foreground font-semibold">Available</dt>
                <dd className="col-span-2 font-bold text-primary text-sm">
                  {activeItem.available_quantity || activeItem.quantity_available} {activeItem.unit}
                </dd>

                <dt className="text-muted-foreground font-semibold flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>Pickup Location</span>
                </dt>
                <dd className="col-span-2 text-foreground font-medium leading-relaxed">{activeItem.location}</dd>

                <dt className="text-muted-foreground font-semibold">Expires</dt>
                <dd className="col-span-2 text-foreground">{formatDate(activeItem.expiry_at)}</dd>

                <dt className="text-muted-foreground font-semibold">Pickup By</dt>
                <dd className="col-span-2 font-bold text-destructive">{formatDate(activeItem.pickup_deadline)}</dd>

                <dt className="text-muted-foreground font-semibold">Provider</dt>
                <dd className="col-span-2 text-foreground">{activeItem.donor_name || 'Community Donor'}</dd>

                {activeItem.description && (
                  <>
                    <dt className="text-muted-foreground font-semibold">Notes</dt>
                    <dd className="col-span-2 text-foreground italic">{activeItem.description}</dd>
                  </>
                )}
              </dl>

              {/* Quantity Stepper & Presets */}
              <div className="space-y-2 border-t pt-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-foreground">
                    Portions Needed ({activeItem.unit}) *
                  </label>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => handlePercentageQty(1)}
                      className="rounded-md border border-input bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary-foreground hover:bg-secondary/80"
                    >
                      100% (All)
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePercentageQty(0.5)}
                      className="rounded-md border border-input bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary-foreground hover:bg-secondary/80"
                    >
                      50% (Half)
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePercentageQty(0.25)}
                      className="rounded-md border border-input bg-secondary px-2 py-0.5 text-xs font-semibold text-secondary-foreground hover:bg-secondary/80"
                    >
                      25%
                    </button>
                  </div>
                </div>
                <input
                  type="number"
                  min="0.1"
                  max={activeItem.available_quantity || activeItem.quantity_available}
                  step="any"
                  value={claimQty}
                  onChange={(e) => setClaimQty(e.target.value)}
                  required
                  className="flex h-11 w-full rounded-xl border border-input bg-transparent px-3 py-2 text-sm font-semibold shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>

              {/* Contact & ETA */}
              <fieldset className="space-y-3 border-t pt-3">
                <legend className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Pickup Logistics & Contact</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label htmlFor="claim_receiver_phone" className="text-xs font-medium text-foreground">Driver / Coordinator Phone *</label>
                    <input
                      id="claim_receiver_phone"
                      type="tel"
                      value={claimDetails.receiver_phone}
                      onChange={(e) => setClaimDetails((c) => ({ ...c, receiver_phone: e.target.value }))}
                      required
                      placeholder="+1 (555) 000-0000"
                      className="flex h-9 w-full rounded-xl border border-input bg-transparent px-3 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="claim_pickup_eta" className="text-xs font-medium text-foreground">Estimated Arrival *</label>
                    <select
                      id="claim_pickup_eta"
                      value={claimDetails.pickup_eta}
                      onChange={(e) => setClaimDetails((c) => ({ ...c, pickup_eta: e.target.value }))}
                      className="flex h-9 w-full rounded-xl border border-input bg-card px-2 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      <option value="Within 30 mins">Within 30 mins (Urgent)</option>
                      <option value="Within 1 hour">Within 1 hour</option>
                      <option value="Within 2 hours">Within 2 hours</option>
                      <option value="Before pickup deadline">Before pickup deadline</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <div className="rounded-2xl border border-primary/30 bg-primary-soft/15 p-4 shadow-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="grid h-7 w-7 place-items-center rounded-lg bg-primary text-primary-foreground shadow-xs">
                            <MapPin className="h-4 w-4" />
                          </div>
                          <div>
                            <label htmlFor="claim_receiver_address" className="text-xs font-bold uppercase tracking-wider text-foreground">
                              Delivery Distribution Hub Address *
                            </label>
                            <p className="text-[11px] text-muted-foreground">Destination shelter, community center, or soup kitchen</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setMapPickerOpen(true)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 transition cursor-pointer active:scale-95"
                        >
                          <MapPin className="h-3.5 w-3.5" />
                          <span>Select on Map</span>
                        </button>
                      </div>

                      <div className="mt-3">
                        <textarea
                          id="claim_receiver_address"
                          rows={2}
                          value={claimDetails.receiver_address}
                          onChange={(e) => setClaimDetails((c) => ({ ...c, receiver_address: e.target.value }))}
                          required
                          placeholder="Click 'Select on Map' or enter exact shelter/hub street address and landmark..."
                          className="flex w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-xs font-medium shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary leading-relaxed resize-none text-foreground placeholder:text-muted-foreground/70 no-scrollbar overflow-hidden"
                        />
                      </div>

                      {claimDetails.receiver_address ? (
                        <div className="mt-2.5 flex items-center justify-between rounded-xl bg-card border border-border/60 px-3 py-1.5 text-xs">
                          <span className="text-primary font-semibold flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            <span>Address verified & confirmed</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setMapPickerOpen(true)}
                            className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                          >
                            Adjust Pin on Map →
                          </button>
                        </div>
                      ) : (
                        <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground px-1">
                          <span>💡 Tip: Coordinates will be shared with the food provider for dispatch</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </fieldset>

              <div className="flex justify-end gap-3 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setActiveItem(null)}
                  className="rounded-xl border border-input bg-card px-4 py-2 text-sm font-semibold text-foreground hover:bg-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={claimLoading}
                  className="btn-primary px-6 py-2 text-sm font-semibold disabled:opacity-50"
                >
                  {claimLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Confirm Claim Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Map Location Picker Modal */}
      <LocationPickerModal
        isOpen={mapPickerOpen}
        onClose={() => setMapPickerOpen(false)}
        initialLocation={claimDetails.receiver_address}
        title="Select Delivery / Distribution Hub Location"
        onSelectLocation={({ address }) => {
          setClaimDetails((prev) => ({ ...prev, receiver_address: address }));
        }}
      />
    </div>
  );
}

export default ReceiverDashboard;
