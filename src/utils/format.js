export function formatDate(date) {
  if (!date) return '—';
  return new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export function formatTimeRemaining(expiryDate, nowTimestamp = Date.now()) {
  if (!expiryDate) return { text: 'No expiry date', level: 'normal', hoursLeft: null };

  const target = new Date(expiryDate).getTime();
  const diffMs = target - nowTimestamp;

  if (diffMs <= 0) {
    return { text: 'Expired', level: 'expired', hoursLeft: 0 };
  }

  const diffHours = diffMs / (1000 * 60 * 60);
  const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  const fullHours = Math.floor(diffHours);

  let text = '';
  let level = 'normal';

  if (diffHours < 2) {
    text = `${diffMins}m left`;
    level = 'critical';
  } else if (diffHours < 6) {
    text = `${fullHours}h ${diffMins}m left`;
    level = 'warning';
  } else if (diffHours < 24) {
    text = `${fullHours}h left`;
    level = 'moderate';
  } else {
    const days = Math.floor(diffHours / 24);
    text = `${days}d ${fullHours % 24}h left`;
    level = 'normal';
  }

  return { text, level, hoursLeft: diffHours };
}

export function formatQuantity(amount, unit) {
  if (!amount && amount !== 0) return '—';
  const cleanUnit = (unit || '').toLowerCase();
  return `${amount} ${cleanUnit}`;
}
