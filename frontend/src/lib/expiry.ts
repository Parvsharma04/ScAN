export type ExpiryStatus = 'expired' | 'urgent' | 'soon' | 'fresh' | 'unknown';

const DAY_MS = 86_400_000;

/** Compare calendar days only, so the time of day doesn't change the answer. */
const toDay = (d: Date): number => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());

/** Whole days from today until the expiry date (negative once expired). */
export function daysLeft(expiry: Date | null, today: Date = new Date()): number | null {
  if (!expiry || Number.isNaN(expiry.getTime())) return null;
  return Math.round((toDay(expiry) - toDay(today)) / DAY_MS);
}

/** Turns an expiry date into a status the UI can color and label. */
export function getExpiryStatus(expiry: Date | null, today: Date = new Date()): ExpiryStatus {
  // No date, or an unreadable one: say "unknown" rather than guess.
  const days = daysLeft(expiry, today);
  if (days === null) return 'unknown';
  if (days < 0) return 'expired';
  if (days < 3) return 'urgent';
  if (days <= 7) return 'soon';
  return 'fresh';
}

/** Plain words for the expiry, always shown next to the color. */
export function expiryLabel(expiry: Date | null, today: Date = new Date()): string {
  const days = daysLeft(expiry, today);
  if (days === null) return 'No date';
  if (days < -1) return `Expired ${-days} days ago`;
  if (days === -1) return 'Expired yesterday';
  if (days === 0) return 'Use today';
  if (days === 1) return '1 day left';
  if (days <= 30) return `${days} days left`;
  return `Until ${expiry!.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`;
}

/** True for items that belong in "Use soon". */
export function isUseSoon(status: ExpiryStatus): boolean {
  return status === 'expired' || status === 'urgent' || status === 'soon';
}

/** Parses an ISO date from the API. */
export function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Date `days` from today as YYYY-MM-DD (what the API expects). */
export function dateInDays(days: number, today: Date = new Date()): string {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Quick choices for the expiry picker. */
export const EXPIRY_PRESETS: { label: string; days: number | null }[] = [
  { label: 'No date', days: null },
  { label: 'Today', days: 0 },
  { label: '3 days', days: 3 },
  { label: '1 week', days: 7 },
  { label: '2 weeks', days: 14 },
  { label: '1 month', days: 30 },
  { label: '3 months', days: 90 },
  { label: '1 year', days: 365 },
];
