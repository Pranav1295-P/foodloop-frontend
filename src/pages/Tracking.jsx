import { useState, useEffect, useMemo } from 'react';
import {
  Truck,
  CheckCircle2,
  MapPin,
  Loader2,
  Clock,
  ExternalLink,
  Phone,
  Package
} from 'lucide-react';
import API from '../services/api';
import { StatusBadge, EmptyState, ErrorAlert } from '../components/StatusBadge';
import { formatDate } from '../utils/format';

const mapSearchUrl = (location) =>
  `https://www.openstreetmap.org/search?query=${encodeURIComponent(location || '')}`;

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
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update claim status');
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
    <div className="mx-auto max-w-4xl px-4 py-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-0.5 text-xs font-semibold text-primary">
            <Truck className="h-3.5 w-3.5" />
            <span>Real-time Logistics</span>
          </div>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-foreground md:text-4xl">
            Donation Tracking
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Update status at each stage so providers know when food is on the road and safely delivered.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex rounded-xl border bg-card p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === 'all' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            All ({claims.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('active')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === 'active' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Active ({activeClaims.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('completed')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              activeTab === 'completed' ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Delivered ({completedClaims.length})
          </button>
        </div>
      </div>

      <div className="mt-8">
        {loading ? (
          <div className="flex justify-center py-16 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : error ? (
          <ErrorAlert message={error} />
        ) : displayedClaims.length > 0 ? (
          <ul className="space-y-4">
            {displayedClaims.map((claim) => {
              const isPendingThis = updatingId === claim.id;
              const isPending = claim.status === 'PENDING';
              const isApproved = claim.status === 'APPROVED';
              const isPickedUp = claim.status === 'PICKED_UP';
              const isDelivered = claim.status === 'COMPLETED';

              return (
                <li
                  key={claim.id}
                  className="rounded-3xl border bg-card p-6 shadow-card transition-all hover:shadow-lift"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-lg font-bold text-foreground">
                          {claim.food_name || 'Food Donation'}
                        </h3>
                        <StatusBadge status={claim.status} />
                      </div>

                      <p className="mt-1 font-display text-base font-extrabold text-primary">{claim.quantity}</p>

                      <div className="mt-2.5 space-y-1.5 text-xs text-muted-foreground">
                        {/* Pickup Location */}
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                            <span>Pickup: <strong className="text-foreground">{claim.location}</strong></span>
                          </p>
                          <a
                            href={mapSearchUrl(claim.location)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 rounded bg-secondary px-1.5 py-0.5 text-[10px] font-semibold text-primary hover:underline"
                          >
                            <ExternalLink className="h-2.5 w-2.5" />
                            <span>Map</span>
                          </a>
                        </div>

                        {/* Receiver Delivery Address */}
                        {claim.receiver_address && (
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="flex items-start gap-1.5">
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary mt-0.5" />
                              <span className="leading-snug">Hub / Destination: <strong className="text-foreground">{claim.receiver_address}</strong></span>
                            </p>
                            <a
                              href={mapSearchUrl(claim.receiver_address)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-0.5 rounded bg-secondary px-1.5 py-0.5 text-[10px] font-semibold text-primary hover:underline"
                            >
                              <ExternalLink className="h-2.5 w-2.5" />
                              <span>Map</span>
                            </a>
                          </div>
                        )}

                        {/* Turn-by-Turn Route Navigation */}
                        {claim.location && claim.receiver_address && (
                          <div className="pt-1">
                            <a
                              href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(claim.location)}&destination=${encodeURIComponent(claim.receiver_address)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary-soft px-2.5 py-1 text-[11px] font-bold text-primary hover:bg-primary/20 transition"
                            >
                              <ExternalLink className="h-3 w-3" />
                              <span>Open Live Route & Turn-by-Turn Navigation</span>
                            </a>
                          </div>
                        )}

                        {claim.donor_name && (
                          <p className="pt-0.5">
                            Provider: <strong className="text-foreground">{claim.donor_name}</strong>
                          </p>
                        )}
                        {claim.donor_phone && (
                          <p className="flex items-center gap-1">
                            <Phone className="h-3 w-3 text-primary" />
                            <a href={`tel:${claim.donor_phone}`} className="text-primary hover:underline font-medium">
                              {claim.donor_phone}
                            </a>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Action Button */}
                    <div className="flex items-center">
                      {isPending && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/30 bg-warning-soft px-3 py-1 text-xs font-semibold text-warning">
                          <Clock className="h-3.5 w-3.5" />
                          Waiting for donor approval
                        </span>
                      )}

                      {isApproved && (
                        <button
                          type="button"
                          disabled={isPendingThis}
                          onClick={() => handleUpdateStatus(claim.id, 'picked_up')}
                          className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold"
                        >
                          {isPendingThis ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Truck className="h-4 w-4" />
                          )}
                          <span>Confirm Pickup</span>
                        </button>
                      )}

                      {isPickedUp && (
                        <button
                          type="button"
                          disabled={isPendingThis}
                          onClick={() => handleUpdateStatus(claim.id, 'delivered')}
                          className="btn-primary inline-flex items-center gap-2 bg-primary px-5 py-2.5 text-xs font-semibold"
                        >
                          {isPendingThis ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4" />
                          )}
                          <span>Mark Delivered & Distributed</span>
                        </button>
                      )}

                      {isDelivered && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary-soft px-3.5 py-1 text-xs font-bold text-primary">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Delivery Completed
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 4-Step Interactive Visual Stepper */}
                  <div className="mt-6 border-t pt-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                      Lifecycle Progress
                    </p>
                    <div className="grid grid-cols-4 gap-2 text-center">
                      {/* Step 1: Claimed */}
                      <div className="flex flex-col items-center">
                        <div className="grid h-7 w-7 place-items-center rounded-full bg-primary text-primary-foreground text-xs font-bold shadow-xs">
                          ✓
                        </div>
                        <span className="mt-1 text-[11px] font-semibold text-foreground">Requested</span>
                        <span className="text-[10px] text-muted-foreground">{formatDate(claim.claimed_at)}</span>
                      </div>

                      {/* Step 2: Approved */}
                      <div className="flex flex-col items-center">
                        <div className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold shadow-xs ${
                          isApproved || isPickedUp || isDelivered ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                        }`}>
                          {isApproved || isPickedUp || isDelivered ? '✓' : '2'}
                        </div>
                        <span className="mt-1 text-[11px] font-semibold text-foreground">Confirmed</span>
                        <span className="text-[10px] text-muted-foreground">
                          {isApproved ? 'Ready for pickup' : isPickedUp || isDelivered ? 'Approved' : 'Pending'}
                        </span>
                      </div>

                      {/* Step 3: Picked Up */}
                      <div className="flex flex-col items-center">
                        <div className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold shadow-xs ${
                          isPickedUp || isDelivered ? 'bg-primary text-primary-foreground' : isApproved ? 'border-2 border-primary bg-primary-soft text-primary animate-pulse' : 'bg-muted text-muted-foreground'
                        }`}>
                          {isDelivered ? '✓' : '3'}
                        </div>
                        <span className="mt-1 text-[11px] font-semibold text-foreground">En Route</span>
                        <span className="text-[10px] text-muted-foreground">
                          {claim.picked_up_at ? formatDate(claim.picked_up_at) : isApproved ? 'Awaiting pickup' : 'Queued'}
                        </span>
                      </div>

                      {/* Step 4: Delivered */}
                      <div className="flex flex-col items-center">
                        <div className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold shadow-xs ${
                          isDelivered ? 'bg-primary text-primary-foreground' : isPickedUp ? 'border-2 border-primary bg-primary-soft text-primary animate-pulse' : 'bg-muted text-muted-foreground'
                        }`}>
                          {isDelivered ? '✓' : '4'}
                        </div>
                        <span className="mt-1 text-[11px] font-semibold text-foreground">Delivered</span>
                        <span className="text-[10px] text-muted-foreground">
                          {claim.delivered_at ? formatDate(claim.delivered_at) : 'Final step'}
                        </span>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            title={activeTab === 'completed' ? "No completed deliveries yet" : "No active deliveries"}
            text="When you claim available food from the Available tab, track pickup and delivery steps right here."
            icon={Package}
          />
        )}
      </div>
    </div>
  );
}

export default Tracking;
