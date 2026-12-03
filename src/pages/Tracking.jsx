import { useState, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, CheckCircle2, Clock, ExternalLink, Loader2, MapPin, Navigation, Package, Phone, Truck } from 'lucide-react';
import API from '../services/api';
import { StatusBadge, EmptyState, ErrorAlert } from '../components/StatusBadge';
import PageHeader from '../components/ui/PageHeader.jsx';
import { RowSkeletons } from '../components/ui/Skeleton.jsx';
import Tabs from '../components/ui/Tabs.jsx';
import { toast } from '../lib/feedback';
import { formatDate } from '../utils/format';

const mapSearchUrl = (location) =>
  `https://www.openstreetmap.org/search?query=${encodeURIComponent(location || '')}`;

// The four stages of a claim, with a truck that drives to the current one.
function Lifecycle({ claim }) {
  const isApproved = claim.status === 'APPROVED';
  const isPickedUp = claim.status === 'PICKED_UP';
  const isDelivered = claim.status === 'COMPLETED';
  const reached = isDelivered ? 3 : isPickedUp ? 2 : isApproved ? 1 : 0;

  const steps = [
    { title: 'Requested', note: formatDate(claim.claimed_at), done: true },
    { title: 'Confirmed', note: isApproved ? 'Ready for pickup' : isPickedUp || isDelivered ? 'Approved' : 'Pending', done: isApproved || isPickedUp || isDelivered },
    { title: 'En Route', note: claim.picked_up_at ? formatDate(claim.picked_up_at) : isApproved ? 'Awaiting pickup' : 'Queued', done: isPickedUp || isDelivered, next: isApproved },
    { title: 'Delivered', note: claim.delivered_at ? formatDate(claim.delivered_at) : 'Final step', done: isDelivered, next: isPickedUp }
  ];

  return (
    <div className="mt-7 rounded-[1.5rem] bg-muted/70 px-3 pb-5 pt-8 sm:px-6">
      <div className="relative">
        <div aria-hidden="true" className="absolute left-[12.5%] right-[12.5%] top-[1.1rem] h-1.5 -translate-y-1/2 rounded-full" style={{ background: 'var(--chart-track)' }}>
          <motion.div className="h-full rounded-full" style={{ background: 'var(--heat)' }} initial={{ width: 0 }} animate={{ width: `${(reached / 3) * 100}%` }} transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }} />
          {!isDelivered && (
            <motion.span className="absolute -top-[2.15rem] text-primary" initial={{ left: '0%' }} animate={{ left: `${(reached / 3) * 100}%` }} transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}>
              <Truck className="size-5 -translate-x-1/2" />
            </motion.span>
          )}
        </div>
        <ol className="relative grid grid-cols-4 gap-1.5 text-center">
          {steps.map((s, i) => (
            <li key={s.title} className="flex flex-col items-center" aria-current={i === reached ? 'step' : undefined}>
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 20, delay: 0.12 * i }} className={`grid size-9 place-items-center rounded-full text-sm font-bold ring-4 ring-muted ${s.done ? 'bg-primary text-primary-foreground' : s.next ? 'bg-card text-primary shadow-[inset_0_0_0_2px_var(--primary)]' : 'bg-card text-muted-foreground'}`}>
                {s.done ? <Check className="size-4" strokeWidth={3} /> : i + 1}
              </motion.span>
              <span className="mt-2.5 text-[0.7rem] font-semibold sm:text-sm leading-tight">{s.title}</span>
              <span className="tnum mt-0.5 text-xs leading-snug text-muted-foreground">{s.note}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Tracking() {
  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  });

  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [refreshCounter, setRefreshCounter] = useState(0);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'active' | 'completed'

  useEffect(() => {
    let ignore = false;
    const fetchClaims = async () => {
      setLoading(true);
      setError('');
      try {
        const requestRes = await API.get('/food/my-requests');

        if (!ignore) {
          const list = (requestRes.data.requests || []).map((d) => ({
            id: d.request_id,
            food_name: d.food_name,
            quantity: `${d.quantity_donated || d.quantity_requested || ''} ${d.unit || ''}`.trim(),
            location: d.location || 'Pickup location unavailable',
            receiver_address: d.receiver_address,
            donor_name: d.donor_name,
            donor_phone: d.donor_phone,
            status: d.completed_at || d.request_status === 'COMPLETED'
              ? 'COMPLETED'
              : d.picked_up_at
                ? 'PICKED_UP'
                : d.request_status,
            claimed_at: d.request_date,
            picked_up_at: d.picked_up_at,
            delivered_at: d.completed_at
          }));

          setClaims(list);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || 'Failed to load tracking data');
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    fetchClaims();
    return () => {
      ignore = true;
    };
  }, [user, refreshCounter]);

  const handleUpdateStatus = async (claimId, nextStatus) => {
    setUpdatingId(claimId);
    try {
      if (nextStatus === 'delivered' || nextStatus === 'COMPLETED') {
        await API.patch(`/food/requests/${claimId}/complete`);
      } else {
        await API.patch(`/food/requests/${claimId}/pickup`);
      }
      setRefreshCounter((c) => c + 1);
      toast.success(nextStatus === 'delivered' || nextStatus === 'COMPLETED' ? 'Delivery recorded' : 'Pickup confirmed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update claim status');
    } finally {
      setUpdatingId(null);
    }
  };

  const activeClaims = useMemo(() => {
    return claims.filter((c) => ['PENDING', 'APPROVED', 'PICKED_UP'].includes(c.status));
  }, [claims]);

  const completedClaims = useMemo(() => {
    return claims.filter((c) => c.status === 'COMPLETED');
  }, [claims]);

  const displayedClaims = useMemo(() => {
    if (activeTab === 'active') return activeClaims;
    if (activeTab === 'completed') return completedClaims;
    return claims;
  }, [claims, activeClaims, completedClaims, activeTab]);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-32 sm:px-6 sm:pt-36">
      <PageHeader icon={Truck} eyebrow="Real-time Logistics" title="Donation Tracking" text="Update status at each stage so providers know when food is on the road and safely delivered." />

      <div className="sticky top-24 z-30 mt-9 flex">
        <Tabs
          label="Filter deliveries"
          value={activeTab}
          onChange={setActiveTab}
          items={[
            { id: 'all', label: `All (${claims.length})` },
            { id: 'active', label: `Active (${activeClaims.length})` },
            { id: 'completed', label: `Delivered (${completedClaims.length})` }
          ]}
        />
      </div>

      <div className="mt-6">
        {loading && claims.length === 0 ? (
          <div className="card"><RowSkeletons count={3} className="h-48 !rounded-[1.5rem]" /></div>
        ) : error ? (
          <ErrorAlert message={error} />
        ) : displayedClaims.length > 0 ? (
          <ul className="grid items-start gap-5 xl:grid-cols-2">
            <AnimatePresence mode="popLayout">
              {displayedClaims.map((claim, i) => {
                const isPendingThis = updatingId === claim.id;
                const isPending = claim.status === 'PENDING';
                const isApproved = claim.status === 'APPROVED';
                const isPickedUp = claim.status === 'PICKED_UP';
                const isDelivered = claim.status === 'COMPLETED';

                return (
                  <motion.li
                    key={claim.id}
                    layout="position"
                    initial={{ opacity: 0, y: 34 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.55, delay: Math.min(i, 6) * 0.06, ease: [0.16, 1, 0.3, 1] }}
                    className="card border-heat p-5 sm:p-7"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                      <h3 className="heading text-2xl">{claim.food_name || 'Food Donation'}</h3>
                      <StatusBadge status={claim.status} />
                    </div>
                    <p className="heading mt-1 text-xl text-primary">{claim.quantity}</p>

                    <div className="mt-4 space-y-2.5 text-[0.9375rem] text-muted-foreground">
                      <div className="flex items-start gap-2.5">
                        <MapPin className="mt-1 size-4 shrink-0 text-ember" />
                        <p>Pickup: <strong className="text-foreground">{claim.location}</strong>{' '}
                          <a href={mapSearchUrl(claim.location)} target="_blank" rel="noreferrer" className="link whitespace-nowrap">Map<ExternalLink className="ml-1 inline size-3.5" /></a>
                        </p>
                      </div>
                      {claim.receiver_address && (
                        <div className="flex items-start gap-2.5">
                          <MapPin className="mt-1 size-4 shrink-0 text-primary" />
                          <p>Hub / Destination: <strong className="text-foreground">{claim.receiver_address}</strong>{' '}
                            <a href={mapSearchUrl(claim.receiver_address)} target="_blank" rel="noreferrer" className="link whitespace-nowrap">Map<ExternalLink className="ml-1 inline size-3.5" /></a>
                          </p>
                        </div>
                      )}
                      {(claim.donor_name || claim.donor_phone) && (
                        <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
                          {claim.donor_name && <span>Provider: <strong className="text-foreground">{claim.donor_name}</strong></span>}
                          {claim.donor_phone && <a href={`tel:${claim.donor_phone}`} className="link inline-flex items-center gap-1.5"><Phone className="size-3.5" />{claim.donor_phone}</a>}
                        </p>
                      )}
                    </div>

                    <Lifecycle claim={claim} />

                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      {isPending && <span className="badge bg-warning-soft !px-3.5 !py-1.5 text-warning"><Clock className="size-4" />Waiting for donor approval</span>}
                      {isApproved && (
                        <button type="button" disabled={isPendingThis} onClick={() => handleUpdateStatus(claim.id, 'picked_up')} className="btn btn-primary">
                          {isPendingThis ? <Loader2 className="animate-spin" /> : <Truck />}<span>Confirm Pickup</span>
                        </button>
                      )}
                      {isPickedUp && (
                        <button type="button" disabled={isPendingThis} onClick={() => handleUpdateStatus(claim.id, 'delivered')} className="btn btn-primary">
                          {isPendingThis ? <Loader2 className="animate-spin" /> : <CheckCircle2 />}<span>Mark Delivered & Distributed</span>
                        </button>
                      )}
                      {isDelivered && <span className="badge bg-primary-soft !px-3.5 !py-1.5 text-primary"><CheckCircle2 className="size-4" />Delivery Completed</span>}
                      {claim.location && claim.receiver_address && (
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(claim.location)}&destination=${encodeURIComponent(claim.receiver_address)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-secondary !whitespace-normal"
                        >
                          <Navigation /><span>Open Live Route & Turn-by-Turn Navigation</span>
                        </a>
                      )}
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        ) : (
          <EmptyState
            title={activeTab === 'completed' ? 'No completed deliveries yet' : 'No active deliveries'}
            text="When you claim available food from the Available tab, track pickup and delivery steps right here."
            icon={Package}
          />
        )}
      </div>
    </div>
  );
}

export default Tracking;
