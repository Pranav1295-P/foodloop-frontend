import { Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';

const statusStyles = {
  available: 'bg-primary-soft text-primary border border-primary/20',
  AVAILABLE: 'bg-primary-soft text-primary border border-primary/20',
  claimed: 'bg-warning-soft text-warning border border-warning/20',
  CLAIMED: 'bg-warning-soft text-warning border border-warning/20',
  picked_up: 'bg-info-soft text-info border border-info/20',
  PICKED_UP: 'bg-info-soft text-info border border-info/20',
  delivered: 'bg-secondary text-secondary-foreground border border-border',
  DELIVERED: 'bg-secondary text-secondary-foreground border border-border',
  COMPLETED: 'bg-secondary text-secondary-foreground border border-border',
  PENDING_APPROVAL: 'bg-warning-soft text-warning border border-warning/20',
  PENDING: 'bg-warning-soft text-warning border border-warning/20',
  APPROVED: 'bg-primary-soft text-primary border border-primary/20',
  REJECTED: 'bg-destructive/10 text-destructive border border-destructive/20',
  EXPIRED: 'bg-destructive/10 text-destructive border border-destructive/20',
  CANCELLED: 'bg-muted text-muted-foreground border border-border'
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
  const style = statusStyles[status] || statusStyles[normalized] || 'bg-muted text-muted-foreground border border-border';
  const label = statusLabels[status] || statusLabels[normalized] || status;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${style}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {label}
    </span>
  );
}

export function ExpiryBadge({ timeInfo }) {
  if (!timeInfo) return null;
  const { text, level } = timeInfo;

  if (level === 'critical') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-destructive/30 bg-destructive/10 px-2.5 py-0.5 text-xs font-semibold text-destructive animate-pulse">
        <AlertTriangle className="h-3 w-3 shrink-0" />
        <span>Urgent: {text}</span>
      </span>
    );
  }

  if (level === 'warning') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-warning/30 bg-warning-soft px-2.5 py-0.5 text-xs font-semibold text-warning">
        <Clock className="h-3 w-3 shrink-0" />
        <span>{text}</span>
      </span>
    );
  }

  if (level === 'expired') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-destructive/20 bg-muted px-2.5 py-0.5 text-xs font-medium text-destructive">
        <span>Expired</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-input bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
      <Clock className="h-3 w-3 shrink-0" />
      <span>{text}</span>
    </span>
  );
}

export function StatCard({ label, value, icon: Icon, trend, subtext }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border bg-card p-5 shadow-card transition-all duration-200 hover:shadow-lift hover:-translate-y-0.5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-foreground tracking-tight">{value}</p>
        </div>
        {Icon && (
          <div className="rounded-xl bg-primary-soft p-2.5 text-primary">
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {(trend || subtext) && (
        <div className="mt-3 flex items-center gap-1.5 text-xs">
          {trend && (
            <span className="font-semibold text-primary">{trend}</span>
          )}
          {subtext && <span className="text-muted-foreground">{subtext}</span>}
        </div>
      )}
    </div>
  );
}

export function EmptyState({ title, text, actionLabel, onAction, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-dashed bg-card p-12 text-center shadow-xs">
      {Icon ? (
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-secondary text-primary">
          <Icon className="h-6 w-6" />
        </div>
      ) : (
        <div className="mx-auto mb-3 h-10 w-10 text-muted-foreground opacity-50">
          <CheckCircle2 className="h-10 w-10 mx-auto" />
        </div>
      )}
      <p className="font-display text-lg font-bold text-foreground">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 btn-primary text-xs"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ErrorAlert({ message }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-medium text-destructive">
      <AlertTriangle className="h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
