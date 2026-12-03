import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlarmClock, BellRing, Building, Calendar, Leaf, Loader2, LogOut, Mail, Phone, Save, ShieldCheck, Sparkles, User } from 'lucide-react';
import { formatDate } from '../utils/format';
import API from '../services/api';
import LocationPickerModal from '../components/LocationPickerModal';
import { ErrorAlert, SuccessNote } from '../components/StatusBadge';
import Reveal from '../components/motion/Reveal.jsx';
import TiltCard from '../components/motion/TiltCard.jsx';
import AddressField from '../components/ui/AddressField.jsx';
import Field from '../components/ui/Field.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import Toggle from '../components/ui/Toggle.jsx';

const PREFERENCES = [
  { key: 'emailAlerts', icon: BellRing, title: 'Instant Surplus Alerts', text: 'Receive instant notifications when new surplus food is listed in your area.' },
  { key: 'urgentExpiryAlerts', icon: AlarmClock, title: 'Urgent Expiry Reminders', text: 'Alerts when an active donation has less than 2 hours before expiration.' },
  { key: 'weeklyReport', icon: Leaf, title: 'Weekly Environmental Digest', text: 'Receive a weekly summary of meals rescued and carbon emissions averted.' }
];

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

  const details = [
    { icon: Mail, label: 'Account Email', value: user?.email || '—' },
    { icon: Building, label: 'Account Role', value: roleLabel },
    { icon: User, label: 'Organization Type', value: user?.account_type || 'Standard' },
    { icon: Calendar, label: 'Member Since', value: formatDate(user?.created_at || new Date().toISOString()) }
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-32 sm:px-6 sm:pt-36">
      <PageHeader icon={Sparkles} eyebrow="Account Settings" title="Profile & Preferences" text="Manage your organization details, verified credentials, and alert settings." />

      <div className="mt-10 grid items-start gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:sticky lg:top-28 lg:col-span-4">
          <Reveal>
            <TiltCard className="on-ink overflow-hidden rounded-[1.75rem] bg-ink p-7 text-on-ink shadow-lift">
              <span aria-hidden="true" className="morph absolute -right-16 -top-20 size-60" style={{ background: 'var(--heat)' }} />
              <div className="relative">
                <span aria-hidden="true" className="display grid size-20 place-items-center rounded-[1.5rem] bg-ink text-4xl text-pistachio ring-1 ring-white/15">{(displayName || user?.name || 'F').trim().charAt(0).toUpperCase()}</span>
                <p className="heading mt-8 break-words text-3xl">{user?.name || 'FoodLoop partner'}</p>
                <div className="mt-6 flex items-center gap-3 rounded-[1.125rem] bg-white/[0.07] p-4">
                  <ShieldCheck className="size-6 shrink-0 text-pistachio" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">Verified Community Partner</p>
                    <p className="text-sm text-on-ink-muted">Certified for food donation & rapid pickup</p>
                  </div>
                  <span className="badge bg-pistachio text-ink">Active</span>
                </div>
              </div>
            </TiltCard>
          </Reveal>
          <Reveal delay={0.1}>
            <dl className="card divide-y px-6">
              {details.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-4 py-4">
                  <Icon className="size-5 shrink-0 text-primary" />
                  <div className="min-w-0"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="break-words font-semibold">{value}</dd></div>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>

        <div className="space-y-5 lg:col-span-8">
          <Reveal delay={0.08}>
            <form onSubmit={handleSave} className="card space-y-5 p-5 sm:p-8">
              <h2 className="heading text-2xl">Contact Information</h2>
              {message.text && (message.type === 'success' ? <SuccessNote message={message.text} /> : <ErrorAlert message={message.text} />)}
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Display Name *" htmlFor="displayName" icon={User}>
                  <input id="displayName" type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required className="control !pl-11" />
                </Field>
                <Field label="Phone Number" htmlFor="phone" icon={Phone}>
                  <input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 (555) 000-0000" className="control !pl-11" />
                </Field>
              </div>
              <AddressField
                id="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                onPick={() => setMapPickerOpen(true)}
                label="Default Kitchen / Distribution Hub Address"
                text="Pre-populates your donation listings and delivery claim requests"
                placeholder="Click 'Select on Map' or enter full street address, building, city, and zip..."
                confirmedText="Default address saved & verified"
                tip="Pin your primary facility on the map so you don’t have to re-type it."
              />
              <div className="flex justify-end">
                <button type="submit" disabled={saving} className="btn btn-primary">{saving ? <Loader2 className="animate-spin" /> : <Save />}Save Profile Changes</button>
              </div>
            </form>
          </Reveal>

          <Reveal delay={0.14}>
            <section className="card p-3 sm:p-5">
              <h2 className="heading px-3 pt-3 text-2xl sm:px-4">Notification Preferences</h2>
              <div className="mt-3 divide-y">
                {PREFERENCES.map((p) => <Toggle key={p.key} icon={p.icon} title={p.title} text={p.text} checked={notifications[p.key]} onChange={() => toggleNotification(p.key)} />)}
              </div>
            </section>
          </Reveal>

          <div className="flex justify-end">
            <button type="button" onClick={handleSignOut} className="btn btn-danger-soft"><LogOut /><span>Sign Out from FoodLoop</span></button>
          </div>
        </div>
      </div>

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
