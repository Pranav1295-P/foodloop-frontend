import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LogOut,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Bell,
  Sparkles,
  User,
  Building,
  Mail,
  Calendar,
  Save,
  Loader2,
  MapPin
} from 'lucide-react';
import { formatDate } from '../utils/format';
import API from '../services/api';
import LocationPickerModal from '../components/LocationPickerModal';

function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  });

  const [displayName, setDisplayName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [mapPickerOpen, setMapPickerOpen] = useState(false);

  // Notification Preferences (local state with lazy initialization)
  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem('foodloop_notifications');
      return saved ? JSON.parse(saved) : { emailAlerts: true, urgentExpiryAlerts: true, weeklyReport: false };
    } catch {
      return { emailAlerts: true, urgentExpiryAlerts: true, weeklyReport: false };
    }
  });

  const toggleNotification = (key) => {
    setNotifications((prev) => {
      const updated = { ...prev, [key]: !prev[key] };
      localStorage.setItem('foodloop_notifications', JSON.stringify(updated));
      return updated;
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!displayName.trim() || displayName.trim().length < 2) {
      setMessage({ type: 'error', text: 'Name must be at least 2 characters' });
      return;
    }

    setSaving(true);
    setMessage({ type: '', text: '' });
    try {
      const res = await API.patch('/auth/profile', {
        name: displayName.trim(),
        phone: phone.trim() || undefined,
        address: address.trim() || undefined
      });
      const updatedUser = { ...user, ...res.data.user };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      window.dispatchEvent(new Event('auth-change'));
      setMessage({ type: 'success', text: res.data.message || 'Profile updated successfully' });
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to update profile' });
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.dispatchEvent(new Event('auth-change'));
    navigate('/auth', { replace: true });
  };

  const roleLabel =
    user?.role === 'DONOR'
      ? 'Food Provider'
      : user?.role === 'RECEIVER'
      ? 'NGO / Receiver'
      : user?.role === 'ADMIN'
      ? 'Administrator'
      : 'User';

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-0.5 text-xs font-semibold text-primary">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Account Settings</span>
        </div>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-foreground md:text-4xl">
          Profile & Preferences
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your organization details, verified credentials, and alert settings.
        </p>
      </div>

      {/* Main Profile Card */}
      <div className="mt-6 rounded-3xl border bg-card p-6 shadow-card space-y-6">
        {/* Verification Status */}
        <div className="flex items-center justify-between rounded-2xl bg-primary-soft/50 p-4 border border-primary/20">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-primary-foreground">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-foreground">Verified Community Partner</p>
              <p className="text-xs text-muted-foreground">Certified for food donation & rapid pickup</p>
            </div>
          </div>
          <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-primary-foreground">
            Active
          </span>
        </div>

        {/* Read-only details */}
        <dl className="grid gap-4 text-xs sm:grid-cols-2 rounded-2xl bg-muted/30 p-4">
          <div className="flex items-center gap-2.5">
            <Mail className="h-4 w-4 text-muted-foreground" />
            <div>
              <dt className="text-muted-foreground">Account Email</dt>
              <dd className="font-semibold text-foreground break-all">{user?.email || '—'}</dd>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Building className="h-4 w-4 text-muted-foreground" />
            <div>
              <dt className="text-muted-foreground">Account Role</dt>
              <dd className="font-semibold text-foreground">{roleLabel}</dd>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <User className="h-4 w-4 text-muted-foreground" />
            <div>
              <dt className="text-muted-foreground">Organization Type</dt>
              <dd className="font-semibold text-foreground">{user?.account_type || 'Standard'}</dd>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <div>
              <dt className="text-muted-foreground">Member Since</dt>
              <dd className="font-semibold text-foreground">
                {formatDate(user?.created_at || new Date().toISOString())}
              </dd>
            </div>
          </div>
        </dl>

        {message.text && (
          <div
            className={`flex items-center gap-2 rounded-2xl p-4 text-sm ${
              message.type === 'success'
                ? 'border border-primary/30 bg-primary-soft text-primary font-medium'
                : 'border border-destructive/30 bg-destructive/10 text-destructive'
            }`}
          >
            {message.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {/* Editable Name & Phone Form */}
        <form onSubmit={handleSave} className="space-y-4 pt-2 border-t">
          <h3 className="font-display text-sm font-bold text-foreground">Contact Information</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="displayName" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Display Name *
              </label>
              <input
                id="displayName"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                className="flex h-10 w-full rounded-xl border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="phone" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Phone Number
              </label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 000-0000"
                className="flex h-10 w-full rounded-xl border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>

            <div className="sm:col-span-2">
              <div className="rounded-2xl border border-primary/30 bg-primary-soft/15 p-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="grid h-7 w-7 place-items-center rounded-lg bg-primary text-primary-foreground shadow-xs">
                      <MapPin className="h-4 w-4" />
                    </div>
                    <div>
                      <label htmlFor="address" className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Default Kitchen / Distribution Hub Address
                      </label>
                      <p className="text-[11px] text-muted-foreground">Pre-populates your donation listings and delivery claim requests</p>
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
                    id="address"
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Click 'Select on Map' or enter full street address, building, city, and zip..."
                    className="flex w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-xs font-medium shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary leading-relaxed resize-none text-foreground placeholder:text-muted-foreground/70 no-scrollbar overflow-hidden"
                  />
                </div>

                {address ? (
                  <div className="mt-2.5 flex items-center justify-between rounded-xl bg-card border border-border/60 px-3 py-1.5 text-xs">
                    <span className="text-primary font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Default address saved & verified</span>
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
                    <span>💡 Tip: Pin your primary facility on the map so you don&apos;t have to re-type it.</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save Profile Changes
            </button>
          </div>
        </form>
      </div>

      {/* Notification Preferences Card */}
      <div className="mt-6 rounded-3xl border bg-card p-6 shadow-card space-y-4">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-primary" />
          <h3 className="font-display text-base font-bold text-foreground">Notification Preferences</h3>
        </div>

        <div className="space-y-3 pt-2">
          <label className="flex items-center justify-between p-3 rounded-2xl border bg-muted/20 cursor-pointer hover:bg-muted/40 transition">
            <div>
              <p className="font-semibold text-sm text-foreground">Instant Surplus Alerts</p>
              <p className="text-xs text-muted-foreground">Receive instant notifications when new surplus food is listed in your area.</p>
            </div>
            <input
              type="checkbox"
              checked={notifications.emailAlerts}
              onChange={() => toggleNotification('emailAlerts')}
              className="h-4 w-4 rounded accent-primary cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-2xl border bg-muted/20 cursor-pointer hover:bg-muted/40 transition">
            <div>
              <p className="font-semibold text-sm text-foreground">Urgent Expiry Reminders</p>
              <p className="text-xs text-muted-foreground">Alerts when an active donation has less than 2 hours before expiration.</p>
            </div>
            <input
              type="checkbox"
              checked={notifications.urgentExpiryAlerts}
              onChange={() => toggleNotification('urgentExpiryAlerts')}
              className="h-4 w-4 rounded accent-primary cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-2xl border bg-muted/20 cursor-pointer hover:bg-muted/40 transition">
            <div>
              <p className="font-semibold text-sm text-foreground">Weekly Environmental Digest</p>
              <p className="text-xs text-muted-foreground">Receive a weekly summary of meals rescued and carbon emissions averted.</p>
            </div>
            <input
              type="checkbox"
              checked={notifications.weeklyReport}
              onChange={() => toggleNotification('weeklyReport')}
              className="h-4 w-4 rounded accent-primary cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Sign Out Action */}
      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 px-5 py-2.5 text-xs font-semibold text-destructive shadow-xs transition hover:bg-destructive/20"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out from FoodLoop</span>
        </button>
      </div>

      {/* Map Location Picker Modal */}
      <LocationPickerModal
        isOpen={mapPickerOpen}
        onClose={() => setMapPickerOpen(false)}
        initialLocation={address}
        title="Select Default Address on Map"
        onSelectLocation={({ address: newAddr }) => {
          setAddress(newAddr);
        }}
      />
    </div>
  );
}

export default Profile;
