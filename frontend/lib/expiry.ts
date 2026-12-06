
export function getExpiryInfo(
  expiryDate: string | null,
  now = new Date(),
) {
  if (!expiryDate) {
    return {
      label: 'No expiry date',
      severity: 'NONE',
      days: null,
      className: 'bg-gray-100 text-gray-700',
    };
  }

  const [year, month, day] = expiryDate
    .slice(0, 10)
    .split('-')
    .map(Number);

  const expiry = Date.UTC(year, month - 1, day);

  const today = Date.UTC(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );

  const days = Math.round((expiry - today) / 86400000);

  if (days < 0) {
    return {
      label: `Expired ${Math.abs(days)} day(s) ago`,
      severity: 'EXPIRED',
      days,
      className: 'bg-red-800 text-white',
    };
  }

  if (days === 0) {
    return {
      label: 'Expires today',
      severity: 'CRITICAL',
      days,
      className: 'bg-red-100 text-red-800',
    };
  }

  if (days <= 3) {
    return {
      label: `${days} day(s) left`,
      severity: 'URGENT',
      days,
      className: 'bg-orange-100 text-orange-800',
    };
  }

  if (days <= 7) {
    return {
      label: `${days} day(s) left`,
      severity: 'EXPIRING_SOON',
      days,
      className: 'bg-yellow-100 text-yellow-800',
    };
  }

  return {
    label: `${days} days left`,
    severity: 'NORMAL',
    days,
    className: 'bg-green-100 text-green-800',
  };
}
