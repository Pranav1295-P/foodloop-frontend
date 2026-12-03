import { useState, useEffect, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Loader2,
  MapPin,
  Package,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Sparkles,
  Trash2,
  Truck,
  Utensils,
  XCircle,
  Zap
} from 'lucide-react';
import API from '../../services/api';
import FoodCard from '../../components/FoodCard.jsx';
import LocationPickerModal from '../../components/LocationPickerModal';
import Reveal from '../../components/motion/Reveal.jsx';
import { StatusBadge, StatCard, EmptyState, ErrorAlert, SuccessNote } from '../../components/StatusBadge';
import AddressField from '../../components/ui/AddressField.jsx';
import Dropzone from '../../components/ui/Dropzone.jsx';
import Fab from '../../components/ui/Fab.jsx';
import Field from '../../components/ui/Field.jsx';
import Modal from '../../components/ui/Modal.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import SearchBox from '../../components/ui/SearchBox.jsx';
import Select from '../../components/ui/Select.jsx';
import { CardSkeletons } from '../../components/ui/Skeleton.jsx';
import Tabs from '../../components/ui/Tabs.jsx';
import Tooltip from '../../components/ui/Tooltip.jsx';
import { useLatched } from '../../hooks/useLatched';
import { toast } from '../../lib/feedback';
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

const STEPS = ['Food', 'Pickup', 'Timing'];
const TIME_PRESETS = [
  { hours: 3, label: '+3h (Hot Food)' },
  { hours: 6, label: '+6h (Buffet/Catering)' },
  { hours: 12, label: '+12h (Tonight)' },
  { hours: 24, label: '+24h (Tomorrow)' }
];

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
      toast.success(status === 'APPROVED' ? 'Claim approved' : 'Claim rejected');
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to update request`);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRemoveDonation = async (foodId) => {
    setActionLoadingId(foodId);
    try {
      await API.delete(`/food/${foodId}`);
      setRefreshCounter((c) => c + 1);
      toast.success('Donation removed');
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove donation');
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

  // --- presentation only from here down
  // Background polling refreshes quietly; skeletons appear on the first load only.
  const firstLoad = loading && donations.length === 0 && requests.length === 0;

  const seenPending = useRef(null);
  useEffect(() => {
    if (loading) return;
    if (seenPending.current !== null && pendingCount > seenPending.current) {
      toast.info('Review it under Incoming Claims & Requests.', 'A new claim just arrived');
    }
    seenPending.current = pendingCount;
  }, [pendingCount, loading]);

  const [step, setStep] = useState(0);
  const formRef = useRef(null);
  const removing = useLatched(donationToRemove);

  const openModal = () => {
    setStep(0);
    setModalOpen(true);
    setModalError('');
    setModalSuccess('');
  };

  // Every step stays mounted, so the form's native rules still cover all fields.
  const firstInvalid = (i) => [...formRef.current.querySelectorAll(`[data-step="${i}"] :is(input, textarea)`)].find((n) => !n.checkValidity());
  const handleStepSubmit = (e) => {
    e.preventDefault();
    for (let i = 0; i <= step; i += 1) {
      const bad = firstInvalid(i);
      if (bad) {
        setStep(i);
        requestAnimationFrame(() => bad.reportValidity());
        return;
      }
    }
    if (step < STEPS.length - 1) setStep(step + 1);
    else handleCreateDonation(e);
  };
  const stepProps = (i) => ({ 'data-step': i, hidden: step !== i, className: 'rise space-y-5' });

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const pool = donations.flatMap((d) => [{ text: d.food_name, kind: 'Food' }, { text: d.location, kind: 'Place' }]);
    const seen = new Set([q]);
    return pool.filter(({ text }) => {
      const key = text?.toLowerCase();
      if (!key || seen.has(key) || !key.includes(q)) return false;
      seen.add(key);
      return true;
    }).slice(0, 6);
  }, [donations, searchQuery]);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-32 sm:px-6 sm:pt-36">
      <PageHeader
        icon={Sparkles}
        eyebrow="Food Provider Portal"
        title={`Hi, ${user?.name || 'Provider'}`}
        text="Manage your kitchen surplus, approve incoming claims, and track live meals rescued."
        actions={
          <>
            <button type="button" onClick={() => setShowReceiptModal(true)} className="btn btn-secondary"><Printer /><span>Export Report</span></button>
            <button type="button" onClick={openModal} className="btn btn-primary"><Plus /><span>Add donation</span></button>
          </>
        }
      />

      <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-6">
        <Reveal className="col-span-2"><StatCard feature label="Pending Claims" value={firstLoad ? '…' : pendingCount} icon={Clock} trend={pendingCount > 0 ? `${pendingCount} need review` : undefined} /></Reveal>
        <Reveal delay={0.06}><StatCard label="Total Listed" value={firstLoad ? '…' : totalCount} icon={Package} /></Reveal>
        <Reveal delay={0.12}><StatCard label="Available" value={firstLoad ? '…' : availableCount} icon={Utensils} /></Reveal>
        <Reveal delay={0.18}><StatCard label="In Transit" value={firstLoad ? '…' : claimedCount} icon={Truck} /></Reveal>
        <Reveal delay={0.24}><StatCard label="Completed" value={firstLoad ? '…' : deliveredCount} icon={CheckCircle2} /></Reveal>
      </div>

      {/* Incoming claims */}
      <section className="mt-16">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="heading text-2xl sm:text-3xl">Incoming Claims & Requests</h2>
            {pendingCount > 0
              ? <span className="badge bg-warning-soft text-warning"><span className="live-dot" />{pendingCount} Pending Action</span>
              : <span className="badge bg-muted text-muted-foreground">0 Pending</span>}
          </div>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span>{requests.length} total request{requests.length === 1 ? '' : 's'}</span>
            <Tooltip text="Updates on its own every 10 seconds">
              <button type="button" onClick={() => setRefreshCounter((c) => c + 1)} className="btn btn-secondary btn-sm"><RefreshCw className={loading ? 'animate-spin' : ''} /><span>Refresh</span></button>
            </Tooltip>
          </div>
        </div>

        {requests.length > 0 ? (
          <ul className="mt-6 grid gap-4 lg:grid-cols-2">
            <AnimatePresence initial={false}>
              {requests.map((r) => (
                <motion.li key={r.request_id} layout="position" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className={`card flex flex-col p-5 sm:p-6 ${r.request_status === 'PENDING' ? 'border-heat is-on' : ''}`}>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="heading text-xl">{r.food_name}</h3>
                    <StatusBadge status={r.request_status} />
                  </div>
                  <p className="heading mt-1 text-lg text-primary">{r.quantity_requested} {r.unit} requested</p>
                  <div className="mt-3 flex-1 space-y-2 text-[0.9375rem] text-muted-foreground">
                    <p>Recipient: <strong className="text-foreground">{r.receiver_name}</strong> <span className="break-all">({r.receiver_email})</span></p>
                    {r.receiver_phone && <p className="flex items-center gap-2"><Phone className="size-4 text-primary" />Contact: <a className="link" href={`tel:${r.receiver_phone}`}>{r.receiver_phone}</a></p>}
                    {r.receiver_address && (
                      <p className="flex items-start gap-2">
                        <MapPin className="mt-1 size-4 shrink-0 text-primary" />
                        <span>Delivery Hub Address: <strong className="text-foreground">{r.receiver_address}</strong>{' '}
                          <a href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(r.receiver_address)}`} target="_blank" rel="noreferrer" title="View exact hub location on map" className="link whitespace-nowrap">Map<ExternalLink className="ml-1 inline size-3.5" /></a>
                        </span>
                      </p>
                    )}
                    <p className="text-sm">Requested {formatDate(r.request_date)}</p>
                  </div>
                  {r.request_status === 'PENDING' && (
                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <button type="button" onClick={() => handleRequestStatus(r.request_id, 'APPROVED')} disabled={actionLoadingId === r.request_id} className="btn btn-primary"><CheckCircle2 />Approve</button>
                      <button type="button" onClick={() => handleRequestStatus(r.request_id, 'REJECTED')} disabled={actionLoadingId === r.request_id} className="btn btn-danger-soft"><XCircle />Reject</button>
                    </div>
                  )}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          <p className="card dots mt-6 px-6 py-12 text-center text-muted-foreground">No incoming claim requests yet. When an NGO or volunteer claims surplus from your listings, it will appear here for 1-click approval.</p>
        )}
      </section>

      {/* Listings */}
      <section className="mt-16">
        <h2 className="heading text-2xl sm:text-3xl">My Food Listings</h2>
        <p className="mt-1 text-muted-foreground">Track status, time remaining, and pickup details.</p>
        <div className="glass relative z-20 mt-6 flex flex-col gap-3 p-3 lg:flex-row lg:items-center">
          <div className="flex-1"><SearchBox label="Filter listings" value={searchQuery} onChange={setSearchQuery} suggestions={suggestions} placeholder="Filter listings by name, description, or pickup location..." /></div>
          <Tabs
            label="Filter by status"
            value={statusFilter}
            onChange={setStatusFilter}
            items={[
              { id: 'all', label: `All (${totalCount})` },
              { id: 'available', label: `Available (${availableCount})` },
              { id: 'claimed', label: `Claimed (${claimedCount})` },
              { id: 'completed', label: `Completed (${deliveredCount})` }
            ]}
          />
        </div>

        <div className="mt-6">
          {firstLoad ? (
            <CardSkeletons count={3} />
          ) : error ? (
            <ErrorAlert message={error} />
          ) : filteredDonations.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {filteredDonations.map((item, i) => (
                  <FoodCard
                    key={item.food_id}
                    item={item}
                    index={i}
                    timeInfo={formatTimeRemaining(item.expiry_at)}
                    imageSrc={item.image_url ? resolveImageSrc(item.image_url) : undefined}
                    locationActions={
                      <div className="flex flex-wrap items-center gap-2">
                        <button type="button" onClick={() => setMapViewerLocation(item)} title="Open interactive map pin" className="btn btn-soft btn-sm"><MapPin /><span>View on Map</span></button>
                        <a href={mapSearchUrl(item.location)} target="_blank" rel="noreferrer" title="Open in OpenStreetMap" className="btn btn-ghost btn-sm"><ExternalLink /><span>OSM Directions</span></a>
                      </div>
                    }
                    footer={!['CANCELLED', 'COMPLETED', 'REJECTED', 'EXPIRED'].includes(item.status) && (
                      <button type="button" onClick={() => setDonationToRemove(item)} disabled={actionLoadingId === item.food_id} className="btn btn-danger-soft w-full">
                        {actionLoadingId === item.food_id ? <Loader2 className="animate-spin" /> : <Trash2 />}Remove donation
                      </button>
                    )}
                  />
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <EmptyState
              icon={Package}
              title="No matching listings found"
              text={searchQuery ? 'Try a different search query or clear filters.' : "Share fresh meals or ingredients with local NGOs by clicking 'Add donation'."}
              actionLabel={!searchQuery ? 'Post First Donation' : undefined}
              onAction={!searchQuery ? openModal : undefined}
            />
          )}
        </div>
      </section>

      {!modalOpen && <Fab icon={Plus} label="Add donation" onClick={openModal} />}

      {/* Add donation */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        busy={submitting}
        size="sm:max-w-2xl"
        icon={Utensils}
        title="Add Surplus Food"
        subtitle="List available food for immediate nonprofit pickup."
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="btn btn-ghost sm:mr-auto">Cancel</button>
            {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="btn btn-secondary"><ArrowLeft />Back</button>}
            <button type="submit" form="donation-form" disabled={submitting} className="btn btn-primary">
              {submitting && <Loader2 className="animate-spin" />}
              {step < STEPS.length - 1 ? <>Next<ArrowRight /></> : 'Submit Donation'}
            </button>
          </>
        }
      >
        <form ref={formRef} id="donation-form" onSubmit={handleStepSubmit} noValidate className="px-5 py-5 sm:px-7">
          <ol className="mb-6 grid grid-cols-3 gap-2">
            {STEPS.map((name, i) => (
              <li key={name}>
                <button type="button" onClick={() => i < step && setStep(i)} disabled={i > step} aria-current={i === step ? 'step' : undefined} className="w-full text-left">
                  <span className="block h-1.5 overflow-hidden rounded-full" style={{ background: 'var(--chart-track)' }}>
                    <motion.span className="block h-full rounded-full" style={{ background: 'var(--heat)' }} initial={false} animate={{ width: i <= step ? '100%' : '0%' }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} />
                  </span>
                  <span className={`mt-2 block text-sm font-semibold ${i === step ? 'text-foreground' : 'text-muted-foreground'}`}>{i + 1}. {name}</span>
                </button>
              </li>
            ))}
          </ol>

          {(modalError || modalSuccess) && <div className="mb-5 space-y-3"><ErrorAlert message={modalError} /><SuccessNote message={modalSuccess} /></div>}

          <div {...stepProps(0)}>
            <Field label="Food item name *" htmlFor="food_name">
              <input id="food_name" type="text" name="food_name" value={formData.food_name} onChange={handleInputChange} placeholder="e.g. 30 Veggie Thalis, Artisan Croissants" required className="control" />
            </Field>
            <div className="grid gap-5 sm:grid-cols-3">
              <Field label="Category *" htmlFor="category_id">
                <Select id="category_id" name="category_id" label="Category" value={formData.category_id} onChange={handleInputChange} options={CATEGORIES.map((c) => ({ value: c.id, label: `${c.icon} ${c.name}` }))} />
              </Field>
              <Field label="Quantity *" htmlFor="quantity_available">
                <input id="quantity_available" type="number" name="quantity_available" min="0.1" step="any" value={formData.quantity_available} onChange={handleInputChange} placeholder="e.g. 25" required className="control" />
              </Field>
              <Field label="Unit *" htmlFor="unit">
                <Select id="unit" name="unit" label="Unit" value={formData.unit} onChange={handleInputChange} options={UNITS.map((u) => ({ value: u, label: u }))} />
              </Field>
            </div>
            <Dropzone
              id="food_photo"
              label="Photo of food (optional)"
              hint="JPG, PNG or WebP, up to 5 MB"
              accept="image/jpeg,image/png,image/webp"
              preview={photoPreview}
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
              onClear={() => {
                setPhotoFile(null);
                setPhotoPreview('');
              }}
            />
          </div>

          <div {...stepProps(1)}>
            <AddressField
              id="donor_location"
              name="location"
              value={formData.location}
              onChange={handleInputChange}
              onPick={() => setMapPickerOpen(true)}
              label="Pickup Address & GPS Pin *"
              text="Street address and navigation pin for driver handoff"
              placeholder="Click 'Select on Map' to pinpoint GPS location or type full address (street, area, landmark, city)..."
              confirmedText="GPS location confirmed"
              tip="Clicking “Select on Map” automatically reverse-geocodes exact street details."
              required
            />
          </div>

          <div {...stepProps(2)}>
            <div className="well rounded-[1.125rem] p-4">
              <p className="label flex items-center gap-2"><Zap className="size-4 text-ember" />Quick Expiry Presets</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {TIME_PRESETS.map((p) => <button key={p.hours} type="button" onClick={() => applyTimePreset(p.hours)} className="chip">{p.label}</button>)}
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-3">
              <Field label="Prepared at *" htmlFor="prepared_at"><input id="prepared_at" type="datetime-local" name="prepared_at" value={formData.prepared_at} onChange={handleInputChange} required className="control !px-3 !text-sm" /></Field>
              <Field label="Expires at *" htmlFor="expiry_at"><input id="expiry_at" type="datetime-local" name="expiry_at" value={formData.expiry_at} onChange={handleInputChange} required className="control !px-3 !text-sm" /></Field>
              <Field label="Pickup by *" htmlFor="pickup_deadline"><input id="pickup_deadline" type="datetime-local" name="pickup_deadline" value={formData.pickup_deadline} onChange={handleInputChange} required className="control !px-3 !text-sm" /></Field>
            </div>
            <Field label="Description & Storage Instructions" htmlFor="description">
              <textarea id="description" name="description" rows={3} value={formData.description} onChange={handleInputChange} placeholder="Keep warm, vegetarian, packed in individual containers, etc." className="control" />
            </Field>
          </div>
        </form>
      </Modal>

      {/* Printable report */}
      <Modal
        open={showReceiptModal}
        onClose={() => setShowReceiptModal(false)}
        size="sm:max-w-lg"
        icon={FileText}
        title="Donation Impact Summary"
        footer={
          <>
            <button type="button" onClick={() => setShowReceiptModal(false)} className="btn btn-secondary">Close</button>
            <button type="button" onClick={() => window.print()} className="btn btn-primary"><Printer />Print Certificate</button>
          </>
        }
      >
        <div className="print-sheet space-y-4 p-5 sm:p-7">
          <div className="on-ink relative overflow-hidden rounded-[1.5rem] bg-ink p-6 text-on-ink">
            <span aria-hidden="true" className="morph absolute -right-14 -top-16 size-44" style={{ background: 'var(--heat)' }} />
            <p className="relative text-sm text-on-ink-muted">Donor Organization</p>
            <p className="display relative mt-1 text-3xl">{user?.name || 'Verified Food Provider'}</p>
            <p className="relative mt-1 break-all text-sm text-on-ink-muted">{user?.email}</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-[1.125rem] bg-muted p-5"><p className="text-sm text-muted-foreground">Total Listings</p><p className="display tnum mt-1 text-4xl">{totalCount}</p></div>
            <div className="rounded-[1.125rem] bg-primary-soft p-5"><p className="text-sm text-muted-foreground">Completed Deliveries</p><p className="display tnum mt-1 text-4xl text-primary">{deliveredCount}</p></div>
          </div>
          <p className="text-muted-foreground">This document certifies that surplus food listed by your organization was collected by verified non-profit partners for charitable meal programs.</p>
        </div>
      </Modal>

      {/* Remove confirmation */}
      <Modal
        open={Boolean(donationToRemove)}
        role="alertdialog"
        size="sm:max-w-md"
        closeOnBackdrop
        busy={Boolean(donationToRemove) && actionLoadingId === donationToRemove.food_id}
        onClose={() => setDonationToRemove(null)}
        hideClose
        icon={Trash2}
        title="Remove this donation?"
        footer={
          <>
            <button type="button" onClick={() => setDonationToRemove(null)} disabled={Boolean(donationToRemove) && actionLoadingId === donationToRemove.food_id} className="btn btn-secondary">Keep donation</button>
            <button
              type="button"
              onClick={async () => {
                const removed = await handleRemoveDonation(donationToRemove.food_id);
                if (removed) setDonationToRemove(null);
              }}
              disabled={!donationToRemove || actionLoadingId === donationToRemove.food_id}
              className="btn btn-danger"
            >
              {donationToRemove && actionLoadingId === donationToRemove.food_id && <Loader2 className="animate-spin" />}
              Remove donation
            </button>
          </>
        }
      >
        <div className="px-5 py-5 sm:px-7">
          <p className="font-semibold">{removing?.food_name}</p>
          <p className="mt-1 text-muted-foreground">This donation will be taken off the live feed. Any pending requests will also be cancelled.</p>
        </div>
      </Modal>

      <LocationPickerModal
        isOpen={mapPickerOpen}
        onClose={() => setMapPickerOpen(false)}
        initialLocation={formData.location}
        title="Select Exact Pickup Location"
        onSelectLocation={({ address }) => {
          setFormData((prev) => ({ ...prev, location: address }));
        }}
      />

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
