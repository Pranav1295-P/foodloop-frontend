import { useState, useEffect, useMemo } from 'react';
import { AnimatePresence } from 'motion/react';
import { HeartHandshake, Loader2, MapPin, Package, Phone, Sparkles, Truck, Utensils, X } from 'lucide-react';
import API from '../../services/api';
import FoodCard from '../../components/FoodCard.jsx';
import { StatCard, EmptyState, ErrorAlert, SuccessNote } from '../../components/StatusBadge';
import LocationPickerModal from '../../components/LocationPickerModal';
import Reveal from '../../components/motion/Reveal.jsx';
import AddressField from '../../components/ui/AddressField.jsx';
import FadeImage from '../../components/ui/FadeImage.jsx';
import Field from '../../components/ui/Field.jsx';
import Modal from '../../components/ui/Modal.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import SearchBox from '../../components/ui/SearchBox.jsx';
import Select from '../../components/ui/Select.jsx';
import { CardSkeletons } from '../../components/ui/Skeleton.jsx';
import { useLatched } from '../../hooks/useLatched';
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

const SORT_OPTIONS = [
  { value: 'soonest', label: 'Expiring Soonest' },
  { value: 'highest_qty', label: 'Highest Quantity' },
  { value: 'newest', label: 'Newest Listed' }
];

const ETA_OPTIONS = [
  { value: 'Within 30 mins', label: 'Within 30 mins (Urgent)' },
  { value: 'Within 1 hour', label: 'Within 1 hour' },
  { value: 'Within 2 hours', label: 'Within 2 hours' },
  { value: 'Before pickup deadline', label: 'Before pickup deadline' }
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

  // --- presentation only from here down
  const firstLoad = loading && foodItems.length === 0;
  const claimItem = useLatched(activeItem);
  const maxClaim = claimItem ? Number(claimItem.available_quantity || claimItem.quantity_available || 1) : 1;

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const pool = foodItems.flatMap((f) => [{ text: f.food_name, kind: 'Food' }, { text: f.donor_name, kind: 'Provider' }, { text: f.location, kind: 'Place' }]);
    const seen = new Set([q]);
    return pool.filter(({ text }) => {
      const key = text?.toLowerCase();
      if (!key || seen.has(key) || !key.includes(q)) return false;
      seen.add(key);
      return true;
    }).slice(0, 6);
  }, [foodItems, searchQuery]);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-32 sm:px-6 sm:pt-36">
      <PageHeader icon={Sparkles} eyebrow="NGO & Receiver Feed" title={`Hi, ${user?.name || 'NGO Partner'}`} text="Browse fresh surplus meals, claim needed portions, and coordinate rapid pickups." />

      <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Reveal className="col-span-2"><StatCard feature label="Available Now" value={firstLoad ? '…' : availableCount} icon={Utensils} subtext="Live in your area" /></Reveal>
        <Reveal delay={0.06}><StatCard label="Approved & En Route" value={firstLoad ? '…' : inTransitCount} icon={Truck} trend={inTransitCount > 0 ? `${inTransitCount} to collect` : undefined} /></Reveal>
        <Reveal delay={0.12}><StatCard label="Meals Rescued" value={firstLoad ? '…' : deliveredCount} icon={HeartHandshake} /></Reveal>
        <Reveal delay={0.18} className="max-lg:col-span-2"><StatCard label="Verified Partners" value={firstLoad ? '…' : locations.length || 1} icon={Package} /></Reveal>
      </div>

      {/* Filters */}
      <Reveal delay={0.1} className="relative z-20 mt-10">
        <div className="glass p-5 sm:p-6">
          <div className="grid gap-5 lg:grid-cols-12">
            <Field label="Search Food or Donor" htmlFor="q" className="lg:col-span-5">
              <SearchBox id="q" value={searchQuery} onChange={setSearchQuery} suggestions={suggestions} placeholder="e.g. Vegetarian, biryani, bread, salad..." />
            </Field>
            <Field label="Pickup Area" htmlFor="location" className="lg:col-span-4">
              <Select id="location" label="Pickup Area" value={selectedLocation} onChange={(e) => setSelectedLocation(e.target.value)} options={[{ value: 'all', label: `All Locations (${locations.length})` }, ...locations.map((l) => ({ value: l, label: l }))]} />
            </Field>
            <Field label="Sort By" htmlFor="sortBy" className="lg:col-span-3">
              <Select id="sortBy" label="Sort By" value={sortBy} onChange={(e) => setSortBy(e.target.value)} options={SORT_OPTIONS} />
            </Field>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm font-semibold text-muted-foreground">Time Window</span>
            {EXPIRY_FILTERS.map((ef) => (
              <button key={ef.id} type="button" aria-pressed={selectedExpiry === ef.id} onClick={() => setSelectedExpiry(ef.id)} className="chip">{ef.label}</button>
            ))}
            {hasActiveFilters && <button type="button" onClick={clearFilters} className="btn btn-ghost btn-sm ml-auto"><X /><span>Reset filters</span></button>}
          </div>
        </div>
      </Reveal>

      <div className="mt-12 flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="heading text-2xl sm:text-3xl">Available Food Listings</h2>
        {!loading && !error && <p className="text-muted-foreground" aria-live="polite">Showing {filteredItems.length} of {foodItems.length} active listings</p>}
      </div>

      <div className="mt-6">
        {firstLoad ? (
          <CardSkeletons count={3} />
        ) : error ? (
          <ErrorAlert message={error} />
        ) : filteredItems.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {filteredItems.map((item, i) => (
                <FoodCard
                  key={item.food_id}
                  item={item}
                  index={i}
                  timeInfo={formatTimeRemaining(item.expiry_at, currentTime)}
                  imageSrc={item.image_url ? resolveImageSrc(item.image_url) : undefined}
                  locationActions={
                    <>
                      <a href={mapSearchUrl(item.location)} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-1.5"><MapPin className="size-4" /><span>View directions on map</span></a>
                      {item.donor_name && <p>Provider: <strong className="text-foreground">{item.donor_name}</strong></p>}
                    </>
                  }
                  footer={
                    <div className="grid grid-cols-2 gap-3">
                      <button type="button" onClick={() => openClaimModal(item)} className="btn btn-secondary">Details</button>
                      <button type="button" onClick={() => openClaimModal(item)} className="btn btn-primary">Claim Food</button>
                    </div>
                  }
                />
              ))}
            </AnimatePresence>
          </div>
        ) : hasActiveFilters ? (
          <EmptyState title="No donations match your filters" text="Try a different food name, another location, or clear the expiry filters." actionLabel="Clear All Filters" onAction={clearFilters} />
        ) : (
          <EmptyState icon={Utensils} title="No food available right now" text="Check back soon — verified food providers post surplus donations regularly throughout the day." />
        )}
      </div>

      {/* Claim / details */}
      <Modal
        open={Boolean(activeItem)}
        onClose={() => setActiveItem(null)}
        busy={claimLoading}
        size="sm:max-w-2xl"
        icon={Utensils}
        title={claimItem?.food_name || 'Claim food'}
        subtitle={`Claiming on behalf of ${user?.name || 'NGO'}`}
        footer={
          <>
            <button type="button" onClick={() => setActiveItem(null)} className="btn btn-ghost">Cancel</button>
            <button type="submit" form="claim-form" disabled={claimLoading} className="btn btn-primary">{claimLoading && <Loader2 className="animate-spin" />}Confirm Claim Request</button>
          </>
        }
      >
        {claimItem && (
          <form id="claim-form" onSubmit={handleClaimSubmit} className="space-y-6 px-5 py-5 sm:px-7">
            {(claimError || claimSuccess) && <div className="space-y-3"><ErrorAlert message={claimError} /><SuccessNote message={claimSuccess} /></div>}
            {claimItem.image_url && <FadeImage src={resolveImageSrc(claimItem.image_url)} alt={claimItem.food_name} className="h-52 rounded-[1.25rem]" />}

            <dl className="grid gap-x-6 gap-y-4 rounded-[1.25rem] bg-muted/70 p-5 sm:grid-cols-2">
              <div><dt className="hint">Available</dt><dd className="heading text-xl text-primary">{claimItem.available_quantity || claimItem.quantity_available} {claimItem.unit}</dd></div>
              <div><dt className="hint">Provider</dt><dd className="font-semibold">{claimItem.donor_name || 'Community Donor'}</dd></div>
              <div><dt className="hint">Expires</dt><dd className="font-semibold">{formatDate(claimItem.expiry_at)}</dd></div>
              <div><dt className="hint">Pickup By</dt><dd className="font-semibold text-destructive">{formatDate(claimItem.pickup_deadline)}</dd></div>
              <div className="sm:col-span-2"><dt className="hint">Pickup Location</dt><dd className="flex items-start gap-2 font-semibold"><MapPin className="mt-1 size-4 shrink-0 text-primary" />{claimItem.location}</dd></div>
              {claimItem.description && <div className="sm:col-span-2"><dt className="hint">Notes</dt><dd>{claimItem.description}</dd></div>}
            </dl>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label htmlFor="claim_qty" className="label">Portions Needed ({claimItem.unit}) *</label>
                <div className="flex gap-2">
                  <button type="button" onClick={() => handlePercentageQty(1)} className="chip">100% (All)</button>
                  <button type="button" onClick={() => handlePercentageQty(0.5)} className="chip">50% (Half)</button>
                  <button type="button" onClick={() => handlePercentageQty(0.25)} className="chip">25%</button>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-4">
                <input type="range" aria-label="Portions slider" min="0.1" max={maxClaim} step="0.1" value={Math.min(Number(claimQty) || 0.1, maxClaim)} onChange={(e) => setClaimQty(String(Number(e.target.value)))} className="range" style={{ '--fill': `${Math.min(100, ((Number(claimQty) || 0) / maxClaim) * 100)}%` }} />
                <input id="claim_qty" type="number" min="0.1" max={claimItem.available_quantity || claimItem.quantity_available} step="any" value={claimQty} onChange={(e) => setClaimQty(e.target.value)} required className="control tnum !w-28 shrink-0 text-center !text-lg font-semibold" />
              </div>
            </div>

            <fieldset>
              <legend className="heading text-lg">Pickup Logistics & Contact</legend>
              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                <Field label="Driver / Coordinator Phone *" htmlFor="claim_receiver_phone" icon={Phone}>
                  <input id="claim_receiver_phone" type="tel" value={claimDetails.receiver_phone} onChange={(e) => setClaimDetails((c) => ({ ...c, receiver_phone: e.target.value }))} required placeholder="+1 (555) 000-0000" className="control !pl-11" />
                </Field>
                <Field label="Estimated Arrival *" htmlFor="claim_pickup_eta">
                  <Select id="claim_pickup_eta" label="Estimated Arrival" value={claimDetails.pickup_eta} onChange={(e) => setClaimDetails((c) => ({ ...c, pickup_eta: e.target.value }))} options={ETA_OPTIONS} />
                </Field>
                <div className="sm:col-span-2">
                  <AddressField
                    id="claim_receiver_address"
                    value={claimDetails.receiver_address}
                    onChange={(e) => setClaimDetails((c) => ({ ...c, receiver_address: e.target.value }))}
                    onPick={() => setMapPickerOpen(true)}
                    label="Delivery Distribution Hub Address *"
                    text="Destination shelter, community center, or soup kitchen"
                    placeholder="Click 'Select on Map' or enter exact shelter/hub street address and landmark..."
                    confirmedText="Address verified & confirmed"
                    tip="Coordinates will be shared with the food provider for dispatch"
                    required
                  />
                </div>
              </div>
            </fieldset>
          </form>
        )}
      </Modal>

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
