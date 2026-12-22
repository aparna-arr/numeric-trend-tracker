const MS_PER_DAY = 86_400_000;

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const pad = (n: number) => String(n).padStart(2, '0');

export function toDay(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const today = () => toDay(new Date());

export function nowMinute(): number {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

/** Whole days since 1970-01-01. Uses UTC so daylight saving never skews the arithmetic. */
export function dayIndex(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / MS_PER_DAY);
}

export function fromIndex(index: number): string {
  return new Date(index * MS_PER_DAY).toISOString().slice(0, 10);
}

export const addDays = (day: string, n: number) => fromIndex(dayIndex(day) + n);
export const daysBetween = (from: string, to: string) => dayIndex(to) - dayIndex(from);

/** 0 = Sunday. 1970-01-01 was a Thursday. */
export const weekday = (day: string) => (((dayIndex(day) + 4) % 7) + 7) % 7;

/** Monday of the week containing `day`. */
export const weekStart = (day: string) => addDays(day, -((weekday(day) + 6) % 7));

/** Accepts YYYY-MM-DD and rejects dates that do not exist, such as 2026-02-30. */
export function parseDay(text: string): string | null {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text.trim());
  if (!m) return null;
  const day = `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
  if (+m[2] < 1 || +m[2] > 12 || +m[3] < 1 || +m[3] > 31) return null;
  return fromIndex(dayIndex(day)) === day ? day : null;
}

/** Accepts "14:05", "2:05 pm", "2pm". Returns minutes after midnight. */
export function parseTime(text: string): number | null {
  const m = /^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i.exec(text.trim());
  if (!m || (!m[2] && !m[3])) return null;
  let hour = +m[1];
  const minute = +(m[2] ?? 0);
  if (m[3]) {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (m[3].toLowerCase() === 'pm' ? 12 : 0);
  }
  return hour < 24 && minute < 60 ? hour * 60 + minute : null;
}

export function formatTime(minute: number): string {
  const h = Math.floor(minute / 60);
  return `${h % 12 || 12}:${pad(minute % 60)} ${h < 12 ? 'am' : 'pm'}`;
}

/** "Mar 4", with the year added when it is not the current one. */
export function formatDay(day: string, reference = today()): string {
  const [y, m, d] = day.split('-').map(Number);
  const short = `${MONTHS[m - 1]} ${d}`;
  return y === +reference.slice(0, 4) ? short : `${short}, ${y}`;
}

export function friendlyDay(day: string, reference = today()): string {
  const ago = daysBetween(day, reference);
  if (ago === 0) return 'Today';
  if (ago === 1) return 'Yesterday';
  return `${WEEKDAYS[weekday(day)].slice(0, 3)}, ${formatDay(day, reference)}`;
}

export const monthLabel = (month: string) => `${MONTHS[+month.slice(5, 7) - 1]} ${month.slice(0, 4)}`;

export function addMonths(month: string, n: number): string {
  const total = +month.slice(0, 4) * 12 + (+month.slice(5, 7) - 1) + n;
  return `${Math.floor(total / 12)}-${pad((total % 12) + 1)}`;
}

/** Every day of a YYYY-MM month. */
export function monthDays(month: string): string[] {
  const first = `${month}-01`;
  const count = daysBetween(first, `${addMonths(month, 1)}-01`);
  return Array.from({ length: count }, (_, i) => addDays(first, i));
}
