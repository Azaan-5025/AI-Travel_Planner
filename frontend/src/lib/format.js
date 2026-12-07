const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** Format a number as Indian rupees, e.g. 48200 -> "₹48,200". */
export function formatINR(value) {
  return inr.format(Number.isFinite(value) ? value : 0);
}

export function formatDate(value, options = {}) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
  }).format(date);
}

export function nightsBetween(start, end) {
  if (!start || !end) return 0;
  const a = new Date(start);
  const b = new Date(end);
  const diff = Math.round((b - a) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}

export function pct(part, total) {
  if (!total) return 0;
  return Math.round((part / total) * 100);
}

/** Add days to an ISO date string and return a new ISO date string. */
export function addDays(isoDate, days) {
  if (!isoDate) return "";
  const date = new Date(isoDate);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export function todayISO(offsetDays = 0) {
  return addDays(new Date().toISOString().slice(0, 10), offsetDays);
}
