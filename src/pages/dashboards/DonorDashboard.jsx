import { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  MapPin,
  Clock,
  Loader2,
  CheckCircle2,
  XCircle,
  X,
  Trash2,
  Search,
  Package,
  Truck,
  Sparkles,
  Printer,
  FileText,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import API from '../../services/api';
import LocationPickerModal from '../../components/LocationPickerModal';
import { StatusBadge, StatCard, EmptyState, ErrorAlert, ExpiryBadge } from '../../components/StatusBadge';
import { formatDate, formatTimeRemaining } from '../../utils/format';

const CATEGORIES = [
  { id: 1, name: 'Cooked Meals', icon: '🍲' },
  { id: 2, name: 'Fruits & Produce', icon: '🍎' },
  { id: 3, name: 'Vegetables & Greens', icon: '🥦' },
  { id: 4, name: 'Bakery & Pastry', icon: '🥖' },
  { id: 5, name: 'Packaged & Dairy', icon: '📦' }
];

const UNITS = ['PORTIONS', 'KG', 'PACKETS', 'BOXES', 'LITRES'];

const resolveImageSrc = (imageUrl) => {
  if (!imageUrl) return '';
  try {
    return new URL(imageUrl, API.defaults.baseURL).toString();
  } catch {
    return imageUrl;
  }
};

const mapSearchUrl = (location) =>
  `https://www.openstreetmap.org/search?query=${encodeURIComponent(location || '')}`;

function toLocalDatetimeString(date) {
  const pad = (n) => String(n).padStart(2, '0');
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const h = pad(date.getHours());
  const min = pad(date.getMinutes());
  return `${y}-${m}-${d}T${h}:${min}`;
}

function DonorDashboard() {
  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  });

  const [donations, setDonations] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshCounter, setRefreshCounter] = useState(0);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'available' | 'claimed' | 'completed'

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [modalSuccess, setModalSuccess] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [donationToRemove, setDonationToRemove] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [mapPickerOpen, setMapPickerOpen] = useState(false);
  const [mapViewerLocation, setMapViewerLocation] = useState(null);

  useEffect(() => () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  const [formData, setFormData] = useState({
    food_name: '',
    category_id: 1,
    quantity_available: '',
    unit: 'PORTIONS',
    location: '',
    prepared_at: '',
    expiry_at: '',
    pickup_deadline: '',
    description: ''
  });

  useEffect(() => {
    let ignore = false;
    const fetchData = async () => {
      setLoading(true);
      setError('');
      try {
        const [reqsRes, foodRes] = await Promise.all([
          API.get('/food/donor-requests'),
          API.get('/food/mine')
        ]);

        if (!ignore) {
          setRequests(reqsRes.data.requests || []);
          setDonations(foodRes.data.food || []);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || 'Failed to load donations');
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    fetchData();
    return () => {
      ignore = true;
    };
  }, [user, refreshCounter]);

  // Periodic polling so incoming claims from receivers appear automatically
  useEffect(() => {
    const timer = setInterval(() => {
      setRefreshCounter((c) => c + 1);
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'category_id' ? Number(value) : value
    }));
  };

  // Smart Presets for quick time filling
  const applyTimePreset = (hours) => {
    const now = new Date();
    const expiry = new Date(now.getTime() + hours * 60 * 60 * 1000);
    // Pickup deadline is 30 mins before expiry or 1 hour before
    const pickup = new Date(expiry.getTime() - Math.min(30 * 60 * 1000, (hours * 0.1) * 60 * 60 * 1000));

    setFormData((prev) => ({
      ...prev,
      prepared_at: toLocalDatetimeString(now),
      expiry_at: toLocalDatetimeString(expiry),
      pickup_deadline: toLocalDatetimeString(pickup)
    }));
  };

  const handleCreateDonation = async (e) => {
    e.preventDefault();
    setModalError('');
    setModalSuccess('');

    const prep = new Date(formData.prepared_at).getTime();
    const exp = new Date(formData.expiry_at).getTime();
    const pickup = new Date(formData.pickup_deadline).getTime();
    const now = Date.now();

    if (pickup <= now) {
      setModalError('Pickup deadline must be in the future');
      return;
    }
    if (exp <= prep || pickup > exp) {
      setModalError('Expiry must be after preparation, and pickup deadline cannot exceed expiry');
      return;
    }

    setSubmitting(true);
    let uploadedPhotoUrl;
    try {
      if (photoFile) {
        const photoRes = await API.post('/food/images', photoFile, {
          headers: { 'Content-Type': photoFile.type }
        });
        uploadedPhotoUrl = photoRes.data.image_url;
      }

      const res = await API.post('/food', {
        ...formData,
        quantity_available: Number(formData.quantity_available),
        description: formData.description || undefined,
        image_url: uploadedPhotoUrl || undefined
      });

      setModalSuccess(res.data.message || 'Donation added successfully! Awaiting review.');
      setTimeout(() => {
        setModalOpen(false);
        setFormData({
          food_name: '',
          category_id: 1,
          quantity_available: '',
          unit: 'PORTIONS',
          location: '',
          prepared_at: '',
          expiry_at: '',
          pickup_deadline: '',
          description: ''
        });
        setPhotoFile(null);
        setPhotoPreview('');
        setRefreshCounter((c) => c + 1);
      }, 1200);
    } catch (err) {
      if (uploadedPhotoUrl) {
        API.delete('/food/images', { data: { image_url: uploadedPhotoUrl } }).catch(() => {});
      }
      setModalError(err.response?.data?.message || err.message || 'Failed to create donation');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestStatus = async (requestId, status) => {
    setActionLoadingId(requestId);
    try {
      await API.patch(`/food/requests/${requestId}/status`, { status });
      setRefreshCounter((c) => c + 1);
    } catch (err) {
      alert(err.response?.data?.message || `Failed to update request`);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRemoveDonation = async (foodId) => {
    setActionLoadingId(foodId);
    try {
      await API.delete(`/food/${foodId}`);
      setRefreshCounter((c) => c + 1);
      return true;
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove donation');
      return false;
    } finally {
      setActionLoadingId(null);
    }
  };

  // Filtered donations
  const filteredDonations = useMemo(() => {
    return donations.filter((item) => {
      if (statusFilter === 'available' && item.status !== 'AVAILABLE') return false;
      if (statusFilter === 'claimed' && !['CLAIMED', 'RESERVED'].includes(item.status)) return false;
      if (statusFilter === 'completed' && item.status !== 'COMPLETED') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = item.food_name?.toLowerCase().includes(q);
        const matchesDesc = item.description?.toLowerCase().includes(q);
        const matchesLoc = item.location?.toLowerCase().includes(q);
        if (!matchesName && !matchesDesc && !matchesLoc) return false;
      }
      return true;
    });
  }, [donations, statusFilter, searchQuery]);

  const totalCount = donations.length;
  const availableCount = donations.filter((d) => d.status === 'AVAILABLE').length;
  const claimedCount = requests.filter((r) => r.request_status === 'APPROVED' || r.request_status === 'CLAIMED').length;
  const pendingCount = requests.filter((r) => r.request_status === 'PENDING').length;
  const deliveredCount = requests.filter((r) => r.request_status === 'COMPLETED').length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Top Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-0.5 text-xs font-semibold text-primary">
            <Sparkles className="h-3 w-3" />
            <span>Food Provider Portal</span>
          </div>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-foreground md:text-4xl">
            Hi, {user?.name || 'Provider'}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your kitchen surplus, approve incoming claims, and track live meals rescued.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowReceiptModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm font-semibold text-foreground shadow-xs hover:bg-secondary transition"
          >
            <Printer className="h-4 w-4 text-muted-foreground" />
            <span>Export Report</span>
          </button>
          <button
            onClick={() => {
              setModalOpen(true);
              setModalError('');
              setModalSuccess('');
            }}
            className="btn-primary px-4 py-2.5 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            <span>Add donation</span>
          </button>
        </div>
      </div>

      {/* 5 Stats Cards Row */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Total Listed" value={loading ? '…' : totalCount} icon={Package} />
        <StatCard label="Available" value={loading ? '…' : availableCount} icon={CheckCircle2} />
        <StatCard
          label="Pending Claims"
          value={loading ? '…' : pendingCount}
          icon={Clock}
          trend={pendingCount > 0 ? `${pendingCount} need review` : undefined}
        />
        <StatCard label="In Transit" value={loading ? '…' : claimedCount} icon={Truck} />
        <StatCard label="Completed" value={loading ? '…' : deliveredCount} icon={CheckCircle2} />
      </div>

      {/* Pending Claims Section */}
      <div className="mt-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-xl font-bold text-foreground">Incoming Claims & Requests</h2>
            {pendingCount > 0 ? (
              <span className="rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-bold text-warning animate-pulse">
                {pendingCount} Pending Action
              </span>
            ) : (
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                0 Pending
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-muted-foreground">
              {requests.length} total request{requests.length === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={() => setRefreshCounter((c) => c + 1)}
              className="inline-flex items-center gap-1 rounded-lg border bg-card px-2.5 py-1 text-xs font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground transition"
              title="Refresh requests"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {requests.length > 0 ? (
          <div className="mt-4 space-y-3">
            {requests.map((r) => (
              <div
                key={r.request_id}
                className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-card transition-all sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-lg font-semibold text-foreground">{r.food_name}</h3>
                    <StatusBadge status={r.request_status} />
                  </div>
                  <p className="mt-1 text-sm font-semibold text-primary">
                    {r.quantity_requested} {r.unit} requested
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Recipient: <strong className="text-foreground">{r.receiver_name}</strong> ({r.receiver_email})
                  </p>
                  {r.receiver_phone && (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Contact: <a className="font-medium text-primary hover:underline" href={`tel:${r.receiver_phone}`}>{r.receiver_phone}</a>
                    </p>
                  )}
                  {r.receiver_address && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <div className="flex items-start gap-1.5 text-foreground bg-muted/40 px-3 py-1.5 rounded-xl border border-border/70 max-w-xl">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-primary mt-0.5" />
                        <span className="leading-snug">
                          Delivery Hub Address: <strong className="font-semibold text-foreground">{r.receiver_address}</strong>
                        </span>
                      </div>
                      <a
                        href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(r.receiver_address)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl bg-secondary border border-border/70 px-2.5 py-1.5 text-[11px] font-semibold text-primary hover:bg-secondary/80 hover:underline"
                        title="View exact hub location on map"
                      >
                        <ExternalLink className="h-3 w-3" />
                        <span>Map</span>
                      </a>
                    </div>
                  )}
                  <p className="mt-1 text-[11px] text-muted-foreground">Requested {formatDate(r.request_date)}</p>
                </div>

                {r.request_status === 'PENDING' && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleRequestStatus(r.request_id, 'APPROVED')}
                      disabled={actionLoadingId === r.request_id}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 transition"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      onClick={() => handleRequestStatus(r.request_id, 'REJECTED')}
                      disabled={actionLoadingId === r.request_id}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2 text-xs font-semibold text-destructive hover:bg-destructive/20 transition"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed bg-card p-6 text-center text-xs text-muted-foreground">
            No incoming claim requests yet. When an NGO or volunteer claims surplus from your listings, it will appear here for 1-click approval.
          </div>
        )}
      </div>

      {/* My Donations Section Header & Search */}
      <div className="mt-12 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-foreground">My Food Listings</h2>
          <p className="text-xs text-muted-foreground">Track status, time remaining, and pickup details.</p>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `All (${totalCount})` },
            { id: 'available', label: `Available (${availableCount})` },
            { id: 'claimed', label: `Claimed (${claimedCount})` },
            { id: 'completed', label: `Completed (${deliveredCount})` }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                statusFilter === tab.id
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'border border-input bg-card text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search Bar */}
      <div className="mt-4 relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter listings by name, description, or pickup location..."
          className="flex h-10 w-full rounded-xl border border-input bg-card pl-10 pr-4 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        />
      </div>

      {/* Grid */}
      <div className="mt-6">
        {loading ? (
          <div className="flex justify-center py-16 text-muted-foreground">
            <Loader2 className="h-7 w-7 animate-spin" />
          </div>
        ) : error ? (
          <ErrorAlert message={error} />
        ) : filteredDonations.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDonations.map((item) => {
              const timeInfo = formatTimeRemaining(item.expiry_at);
              return (
                <article
                  key={item.food_id}
                  className="flex flex-col justify-between rounded-2xl border bg-card p-5 shadow-card transition-all hover:shadow-lift"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-lg font-bold text-foreground">{item.food_name}</h3>
                      <StatusBadge status={item.status} />
                    </div>

                    {item.image_url && (
                      <img
                        src={resolveImageSrc(item.image_url)}
                        alt={item.food_name}
                        loading="lazy"
                        className="mb-3 mt-3 h-40 w-full rounded-xl object-cover"
                      />
                    )}

                    <div className="mt-2 flex items-center justify-between">
                      <p className="font-display text-base font-bold text-primary">
                        {item.available_quantity || item.quantity_available} {item.unit}
                      </p>
                      <ExpiryBadge timeInfo={timeInfo} />
                    </div>

                    <div className="mt-3 space-y-2 text-xs text-muted-foreground border-t pt-3">
                      <div>
                        <p className="flex items-start gap-2">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-primary mt-0.5" />
                          <span className="font-medium text-foreground leading-snug">{item.location}</span>
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setMapViewerLocation(item)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary-soft px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-primary/20 transition cursor-pointer"
                            title="Open interactive map pin"
                          >
                            <MapPin className="h-3.5 w-3.5" />
                            <span>View on Map</span>
                          </button>
                          <a
                            href={mapSearchUrl(item.location)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition"
                            title="Open in OpenStreetMap"
                          >
                            <ExternalLink className="h-3 w-3" />
                            <span>OSM Directions</span>
                          </a>
                        </div>
                      </div>

                      <p className="flex items-center gap-2 pt-1 border-t border-border/50">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span>Pickup deadline: <strong className="text-foreground">{formatDate(item.pickup_deadline)}</strong></span>
                      </p>
                    </div>

                    {item.description && (
                      <p className="mt-3 line-clamp-2 text-xs text-muted-foreground italic bg-muted/30 p-2 rounded-lg">
                        "{item.description}"
                      </p>
                    )}
                  </div>

                  {!['CANCELLED', 'COMPLETED', 'REJECTED', 'EXPIRED'].includes(item.status) && (
                    <button
                      type="button"
                      onClick={() => setDonationToRemove(item)}
                      disabled={actionLoadingId === item.food_id}
                      className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive/20 disabled:opacity-50 transition"
                    >
                      {actionLoadingId === item.food_id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                      Remove donation
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="No matching listings found"
            text={searchQuery ? "Try a different search query or clear filters." : "Share fresh meals or ingredients with local NGOs by clicking 'Add donation'."}
            actionLabel={!searchQuery ? "Post First Donation" : undefined}
            onAction={!searchQuery ? () => setModalOpen(true) : undefined}
          />
        )}
      </div>

      {/* Add Donation Modal Dialog with Quick Presets */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto no-scrollbar bg-black/60 p-4 backdrop-blur-xs"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-donation-title"
            className="my-auto max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto no-scrollbar overscroll-contain rounded-3xl border bg-card p-6 shadow-2xl"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            <div className="sticky top-0 z-10 -mx-6 -mt-6 flex items-center justify-between border-b bg-card px-6 pb-4 pt-6">
              <div>
                <h2 id="add-donation-title" className="font-display text-xl font-bold text-foreground">Add Surplus Food</h2>
                <p className="text-xs text-muted-foreground">List available food for immediate nonprofit pickup.</p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalError && <div className="mt-4"><ErrorAlert message={modalError} /></div>}
            {modalSuccess && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-primary/30 bg-primary-soft p-3 text-sm font-medium text-primary">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{modalSuccess}</span>
              </div>
            )}

            <form onSubmit={handleCreateDonation} className="mt-4 space-y-4">
              {/* Quick Preset Buttons for Time */}
              <div className="rounded-xl border bg-muted/30 p-3">
                <p className="text-xs font-semibold text-foreground mb-2">⚡ Quick Expiry Presets:</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => applyTimePreset(3)}
                    className="rounded-lg border border-input bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-secondary hover:text-primary transition"
                  >
                    +3h (Hot Food)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTimePreset(6)}
                    className="rounded-lg border border-input bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-secondary hover:text-primary transition"
                  >
                    +6h (Buffet/Catering)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTimePreset(12)}
                    className="rounded-lg border border-input bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-secondary hover:text-primary transition"
                  >
                    +12h (Tonight)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTimePreset(24)}
                    className="rounded-lg border border-input bg-card px-2.5 py-1 text-xs font-medium text-foreground hover:bg-secondary hover:text-primary transition"
                  >
                    +24h (Tomorrow)
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Food item name *</label>
                <input
                  type="text"
                  name="food_name"
                  value={formData.food_name}
                  onChange={handleInputChange}
                  placeholder="e.g. 30 Veggie Thalis, Artisan Croissants"
                  required
                  className="flex h-10 w-full rounded-xl border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>

              {/* Category, Quantity, Unit in balanced 3-column row */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label htmlFor="category_id" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Category *</label>
                  <select
                    id="category_id"
                    name="category_id"
                    value={formData.category_id}
                    onChange={handleInputChange}
                    className="flex h-10 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.icon} {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Quantity *</label>
                  <input
                    type="number"
                    name="quantity_available"
                    min="0.1"
                    step="any"
                    value={formData.quantity_available}
                    onChange={handleInputChange}
                    placeholder="e.g. 25"
                    required
                    className="flex h-10 w-full rounded-xl border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Unit *</label>
                  <select
                    name="unit"
                    value={formData.unit}
                    onChange={handleInputChange}
                    className="flex h-10 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Dedicated Attractive Full-Width Pickup Location Card */}
              <div className="rounded-2xl border border-primary/30 bg-primary-soft/15 p-4 shadow-xs transition-all">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="grid h-7 w-7 place-items-center rounded-lg bg-primary text-primary-foreground shadow-xs">
                      <MapPin className="h-4 w-4" />
                    </div>
                    <div>
                      <label htmlFor="donor_location" className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Pickup Address & GPS Pin *
                      </label>
                      <p className="text-[11px] text-muted-foreground">Street address and navigation pin for driver handoff</p>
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
                    id="donor_location"
                    name="location"
                    rows={2}
                    value={formData.location}
                    onChange={handleInputChange}
                    placeholder="Click 'Select on Map' to pinpoint GPS location or type full address (street, area, landmark, city)..."
                    required
                    className="flex w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-xs font-medium shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary leading-relaxed resize-none text-foreground placeholder:text-muted-foreground/70 no-scrollbar overflow-hidden"
                  />
                </div>

                {formData.location ? (
                  <div className="mt-2.5 flex items-center justify-between rounded-xl bg-card border border-border/60 px-3 py-1.5 text-xs">
                    <span className="text-primary font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>GPS location confirmed</span>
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
                    <span>💡 Tip: Clicking &quot;Select on Map&quot; automatically reverse-geocodes exact street details.</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label htmlFor="prepared_at" className="text-xs font-semibold text-muted-foreground">Prepared at *</label>
                  <input
                    id="prepared_at"
                    type="datetime-local"
                    name="prepared_at"
                    value={formData.prepared_at}
                    onChange={handleInputChange}
                    required
                    className="h-10 w-full rounded-xl border border-input bg-transparent px-3 py-2 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="expiry_at" className="text-xs font-semibold text-muted-foreground">Expires at *</label>
                  <input
                    id="expiry_at"
                    type="datetime-local"
                    name="expiry_at"
                    value={formData.expiry_at}
                    onChange={handleInputChange}
                    required
                    className="h-10 w-full rounded-xl border border-input bg-transparent px-3 py-2 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="pickup_deadline" className="text-xs font-semibold text-muted-foreground">Pickup by *</label>
                  <input
                    id="pickup_deadline"
                    type="datetime-local"
                    name="pickup_deadline"
                    value={formData.pickup_deadline}
                    onChange={handleInputChange}
                    required
                    className="h-10 w-full rounded-xl border border-input bg-transparent px-3 py-2 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Description & Storage Instructions</label>
                <textarea
                  name="description"
                  rows={2}
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Keep warm, vegetarian, packed in individual containers, etc."
                  className="flex w-full rounded-xl border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="food_photo" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Photo of food (optional)</label>
                <input
                  id="food_photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
                      setModalError('Choose a JPG, PNG, or WebP photo.');
                      event.target.value = '';
                      return;
                    }
                    if (file.size > 5 * 1024 * 1024) {
                      setModalError('Photo must be 5 MB or smaller.');
                      event.target.value = '';
                      return;
                    }
                    setModalError('');
                    setPhotoFile(file);
                    setPhotoPreview(URL.createObjectURL(file));
                  }}
                  className="block w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-primary-soft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-primary hover:file:bg-primary/20"
                />
                {photoPreview && (
                  <div className="relative w-fit">
                    <img src={photoPreview} alt="Food photo preview" className="h-32 w-48 rounded-xl object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoFile(null);
                        setPhotoPreview('');
                      }}
                      className="absolute right-2 top-2 rounded-full bg-black/70 p-1.5 text-white hover:bg-black"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-input bg-card px-4 py-2 text-sm font-semibold text-foreground hover:bg-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary px-6 py-2 text-sm font-semibold disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Submit Donation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Export / Print Summary Modal */}
      {showReceiptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b pb-4">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                <h2 className="font-display text-lg font-bold text-foreground">Donation Impact Summary</h2>
              </div>
              <button onClick={() => setShowReceiptModal(false)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <div className="rounded-xl bg-muted/40 p-4">
                <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Donor Organization</p>
                <p className="font-display text-lg font-bold text-foreground">{user?.name || 'Verified Food Provider'}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border p-3">
                  <p className="text-xs text-muted-foreground">Total Listings</p>
                  <p className="font-display text-xl font-bold text-foreground">{totalCount}</p>
                </div>
                <div className="rounded-xl border p-3">
                  <p className="text-xs text-muted-foreground">Completed Deliveries</p>
                  <p className="font-display text-xl font-bold text-primary">{deliveredCount}</p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                This document certifies that surplus food listed by your organization was collected by verified non-profit partners for charitable meal programs.
              </p>
            </div>
            <div className="mt-6 flex justify-end gap-3 pt-3 border-t">
              <button
                type="button"
                onClick={() => setShowReceiptModal(false)}
                className="rounded-xl border border-input bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-secondary"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-primary px-4 py-2 text-xs font-semibold"
              >
                <Printer className="h-4 w-4" />
                Print Certificate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Remove Confirmation Dialog */}
      {donationToRemove && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && actionLoadingId !== donationToRemove.food_id) {
              setDonationToRemove(null);
            }
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="remove-donation-title"
            className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-xl"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h2 id="remove-donation-title" className="font-display text-xl font-bold text-foreground">
                  Remove this donation?
                </h2>
                <p className="mt-1 font-semibold text-foreground">{donationToRemove.food_name}</p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  This donation will be taken off the live feed. Any pending requests will also be cancelled.
                </p>
              </div>
            </div>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setDonationToRemove(null)}
                disabled={actionLoadingId === donationToRemove.food_id}
                className="rounded-xl border border-input bg-card px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-secondary disabled:opacity-50"
              >
                Keep donation
              </button>
              <button
                type="button"
                onClick={async () => {
                  const removed = await handleRemoveDonation(donationToRemove.food_id);
                  if (removed) setDonationToRemove(null);
                }}
                disabled={actionLoadingId === donationToRemove.food_id}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-destructive px-4 py-2.5 text-sm font-semibold text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
              >
                {actionLoadingId === donationToRemove.food_id && <Loader2 className="h-4 w-4 animate-spin" />}
                Remove donation
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Location Picker Modal (Create Flow) */}
      <LocationPickerModal
        isOpen={mapPickerOpen}
        onClose={() => setMapPickerOpen(false)}
        initialLocation={formData.location}
        title="Select Exact Pickup Location"
        onSelectLocation={({ address }) => {
          setFormData((prev) => ({ ...prev, location: address }));
        }}
      />

      {/* Location Viewer Modal (My Food Listings Card Flow) */}
      {mapViewerLocation && (
        <LocationPickerModal
          isOpen={Boolean(mapViewerLocation)}
          onClose={() => setMapViewerLocation(null)}
          initialLocation={mapViewerLocation.location || ''}
          title={`Pickup Location: ${mapViewerLocation.food_name || 'Food Listing'}`}
          onSelectLocation={() => {
            setMapViewerLocation(null);
          }}
        />
      )}
    </div>
  );
}

export default DonorDashboard;
