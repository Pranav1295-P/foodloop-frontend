import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import Counter from './motion/Counter';
import TiltCard from './motion/TiltCard';

const statusStyles = {
  available: 'bg-primary-soft text-primary',
  AVAILABLE: 'bg-primary-soft text-primary',
  claimed: 'bg-warning-soft text-warning',
  CLAIMED: 'bg-warning-soft text-warning',
  picked_up: 'bg-info-soft text-info',
  PICKED_UP: 'bg-info-soft text-info',
  delivered: 'bg-secondary text-secondary-foreground',
  DELIVERED: 'bg-secondary text-secondary-foreground',
  COMPLETED: 'bg-secondary text-secondary-foreground',
  PENDING_APPROVAL: 'bg-warning-soft text-warning',
  PENDING: 'bg-warning-soft text-warning',
  APPROVED: 'bg-primary-soft text-primary',
  REJECTED: 'bg-destructive-soft text-destructive',
  EXPIRED: 'bg-destructive-soft text-destructive',
  CANCELLED: 'bg-muted text-muted-foreground'
};

const statusLabels = {
  available: 'Available',
  AVAILABLE: 'Available',
  claimed: 'Claimed',
  CLAIMED: 'Claimed',
  picked_up: 'Picked Up',
  PICKED_UP: 'Picked Up',
  delivered: 'Delivered',
  DELIVERED: 'Delivered',
  COMPLETED: 'Completed',
  PENDING_APPROVAL: 'Pending Approval',
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  EXPIRED: 'Expired',
  CANCELLED: 'Cancelled'
};

export function StatusBadge({ status }) {
  const normalized = status ? String(status).toLowerCase() : '';
  const style = statusStyles[status] || statusStyles[normalized] || 'bg-muted text-muted-foreground';
  const label = statusLabels[status] || statusLabels[normalized] || status;

  return (
    <motion.span key={status} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 22 }} className={`badge ${style}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {label}
    </motion.span>
  );
}

export function ExpiryBadge({ timeInfo }) {
  if (!timeInfo) return null;
  const { text, level } = timeInfo;

  if (level === 'critical') {
    return <span className="badge bg-destructive-soft text-destructive"><span className="live-dot" />Urgent: {text}</span>;
  }
  if (level === 'warning') {
    return <span className="badge bg-warning-soft text-warning"><Clock className="size-3.5 shrink-0" />{text}</span>;
  }
  if (level === 'expired') {
    return <span className="badge bg-muted text-destructive">Expired</span>;
  }
  return <span className="badge bg-muted text-muted-foreground"><Clock className="size-3.5 shrink-0" />{text}</span>;
}

/* The golden window: how much time is left, drawn as cooling heat over 24 hours. */
export function WindowMeter({ timeInfo }) {
  if (!timeInfo || timeInfo.hoursLeft === null) return null;
  const left = Math.min(1, Math.max(0.02, timeInfo.hoursLeft / 24));
  return (
    <div className="h-1.5 overflow-hidden rounded-full" style={{ background: 'var(--chart-track)' }} aria-hidden="true">
      <motion.div className="h-full rounded-full" initial={{ width: 0 }} whileInView={{ width: `${left * 100}%` }} viewport={{ once: true }} transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }} style={{ background: 'var(--heat)', backgroundSize: `${100 / left}% 100%` }} />
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, trend, subtext, feature = false }) {
  return (
    <TiltCard max={5} className={`h-full overflow-hidden rounded-[1.75rem] p-5 sm:p-6 ${feature ? 'on-ink border border-ink-raised bg-ink text-on-ink shadow-lift' : 'card'}`}>
      {feature && <span aria-hidden="true" className="morph absolute -right-14 -top-16 size-32 opacity-80 sm:-right-12 sm:-top-14 sm:size-44" style={{ background: 'var(--heat)' }} />}
      <div className="relative flex h-full flex-col justify-between gap-5">
        <div className="flex items-start justify-between gap-3">
          <p className={`text-sm font-semibold ${feature ? 'text-on-ink-muted' : 'text-muted-foreground'}`}>{label}</p>
          {Icon && <span className={`grid size-10 shrink-0 place-items-center rounded-2xl ${feature ? 'bg-ink text-pistachio' : 'bg-primary-soft text-primary'}`}><Icon className="size-5" /></span>}
        </div>
        <div>
          <p className="display text-[clamp(2.1rem,4vw,3.2rem)]"><Counter value={value} /></p>
          {(trend || subtext) && (
            <p className="mt-1.5 flex flex-wrap gap-x-1.5 text-sm">
              {trend && <span className={`font-semibold ${feature ? 'text-pistachio' : 'text-primary'}`}>{trend}</span>}
              {subtext && <span className={feature ? 'text-on-ink-muted' : 'text-muted-foreground'}>{subtext}</span>}
            </p>
          )}
        </div>
      </div>
    </TiltCard>
  );
}

export function EmptyState({ title, text, actionLabel, onAction, icon: Icon = CheckCircle2 }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="card dots flex flex-col items-center px-6 py-14 text-center">
      <span className="relative grid size-24 place-items-center">
        <svg viewBox="0 0 96 96" className="absolute inset-0" fill="none" aria-hidden="true" style={{ animation: 'slow-spin 14s linear infinite' }}>
          <circle cx="48" cy="48" r="44" stroke="var(--chart-track)" strokeWidth="5" />
          <circle cx="48" cy="48" r="44" stroke="var(--saffron)" strokeWidth="5" strokeLinecap="round" strokeDasharray="70 220" />
        </svg>
        <Icon className="size-9 text-primary" />
      </span>
      <p className="heading mt-6 text-2xl text-foreground">{title}</p>
      <p className="mt-2 max-w-sm text-muted-foreground">{text}</p>
      {actionLabel && onAction && <button type="button" onClick={onAction} className="btn btn-primary mt-6">{actionLabel}</button>}
    </motion.div>
  );
}

export function ErrorAlert({ message }) {
  const ref = useRef(null);
  useEffect(() => {
    if (message) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [message]);
  if (!message) return null;
  return (
    <div key={message} ref={ref} role="alert" className="shake flex items-center gap-3 rounded-[1.125rem] bg-destructive-soft p-4 font-medium text-destructive">
      <AlertTriangle className="size-5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function SuccessNote({ message }) {
  if (!message) return null;
  return (
    <motion.div role="status" initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="flex items-center gap-3 rounded-[1.125rem] bg-primary-soft p-4 font-medium text-primary">
      <svg viewBox="0 0 24 24" className="size-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <motion.circle cx="12" cy="12" r="10" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5 }} />
        <motion.path d="M7.5 12.5l3 3 6-7" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3, delay: 0.4 }} />
      </svg>
      <span>{message}</span>
    </motion.div>
  );
}
