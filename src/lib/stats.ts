import { addDays, dayIndex, daysBetween, weekday, weekStart } from './dates.ts';
import type { Combine, DayValue, Entry, Field } from './types.ts';

export const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** Entries in the order they happened. Entries without a time sort before timed ones that day. */
export function chronological(entries: Entry[]): Entry[] {
  return [...entries].sort(
    (a, b) => a.day.localeCompare(b.day) || (a.minute ?? -1) - (b.minute ?? -1) || a.id - b.id,
  );
}

function combineValues(values: number[], how: Combine): number {
  if (how === 'last') return values[values.length - 1];
  const total = values.reduce((a, b) => a + b, 0);
  return how === 'sum' ? total : total / values.length;
}

/** One value per day that has entries. Days without entries are absent, never zero. */
export function dailyValues(entries: Entry[], how: Combine): DayValue[] {
  const byDay = new Map<string, number[]>();
  for (const e of chronological(entries)) {
    const list = byDay.get(e.day);
    if (list) list.push(e.value);
    else byDay.set(e.day, [e.value]);
  }
  return [...byDay].map(([day, values]) => ({ day, value: combineValues(values, how), count: values.length }));
}

export const inRange = (days: DayValue[], start: string, end: string) =>
  days.filter((d) => d.day >= start && d.day <= end);

/**
 * Today's running total is still growing, so counting it would drag averages down every morning.
 * It is left out of statistics for added-up fields, unless it is all there is.
 */
export function settledDays(days: DayValue[], how: Combine, today: string): DayValue[] {
  if (how !== 'sum') return days;
  const settled = days.filter((d) => d.day < today);
  return settled.length ? settled : days;
}

/** Trailing average over calendar days, so gaps in logging do not stretch the window. */
export function movingAverage(days: DayValue[], window = 7): DayValue[] {
  let from = 0;
  return days.map((d, i) => {
    const earliest = addDays(d.day, 1 - window);
    while (days[from].day < earliest) from++;
    const slice = days.slice(from, i + 1);
    return { day: d.day, value: mean(slice.map((s) => s.value)), count: slice.length };
  });
}

/** Average of the daily values in each Monday-to-Sunday week, dated by its Monday. */
export function weeklyAverages(days: DayValue[]): DayValue[] {
  const weeks = new Map<string, number[]>();
  for (const d of days) {
    const key = weekStart(d.day);
    weeks.set(key, [...(weeks.get(key) ?? []), d.value]);
  }
  return [...weeks].map(([day, values]) => ({ day, value: mean(values), count: values.length }));
}

export type Trend = { direction: 'up' | 'down' | 'flat'; perWeek: number };

/**
 * Least-squares slope. Reported as a direction only when the slope is at least twice its standard
 * error, so ordinary day-to-day noise reads as "steady". Null when there is too little to judge.
 */
export function trend(days: DayValue[]): Trend | null {
  if (days.length < 5 || daysBetween(days[0].day, days[days.length - 1].day) < 6) return null;
  const xs = days.map((d) => dayIndex(d.day));
  const ys = days.map((d) => d.value);
  const mx = mean(xs);
  const my = mean(ys);
  let sxx = 0;
  let sxy = 0;
  xs.forEach((x, i) => {
    sxx += (x - mx) ** 2;
    sxy += (x - mx) * (ys[i] - my);
  });
  const slope = sxy / sxx;
  const residual = ys.reduce((sum, y, i) => sum + (y - my - slope * (xs[i] - mx)) ** 2, 0);
  const error = Math.sqrt(residual / (days.length - 2) / sxx);
  const clear = Math.abs(slope) > 1e-12 && Math.abs(slope) >= 2 * error;
  return { direction: !clear ? 'flat' : slope > 0 ? 'up' : 'down', perWeek: slope * 7 };
}

export type Bucket = { label: string; value: number | null; count: number };

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Average daily value for each day of the week, Monday first. */
export function weekdayProfile(days: DayValue[]): Bucket[] {
  return [1, 2, 3, 4, 5, 6, 0].map((w) => {
    const values = days.filter((d) => weekday(d.day) === w).map((d) => d.value);
    return { label: SHORT_DAYS[w], value: values.length ? mean(values) : null, count: values.length };
  });
}

/** True when weekdays differ by more than chance would explain (one-way F test, about 5% level). */
export function weekdaysDiffer(days: DayValue[]): boolean {
  const groups = new Map<number, number[]>();
  for (const d of days) groups.set(weekday(d.day), [...(groups.get(weekday(d.day)) ?? []), d.value]);
  if (groups.size < 7 || [...groups.values()].some((g) => g.length < 3)) return false;
  const grand = mean(days.map((d) => d.value));
  let between = 0;
  let within = 0;
  for (const g of groups.values()) {
    const m = mean(g);
    between += g.length * (m - grand) ** 2;
    within += g.reduce((s, v) => s + (v - m) ** 2, 0);
  }
  // 2.85 is the 5% cut-off for the smallest group sizes allowed here; larger samples need less.
  return between > 0 && between / 6 / (within / (days.length - 7)) > 2.85;
}

const TIME_BLOCKS = ['12–4a', '4–8a', '8a–12p', '12–4p', '4–8p', '8p–12a'];

/**
 * Pattern across the day in four-hour blocks. Added-up fields show the average amount per logged
 * day in each block; the others show the average reading.
 */
export function timeOfDayProfile(entries: Entry[], how: Combine): Bucket[] {
  const timed = entries.filter((e) => e.minute !== null);
  const loggedDays = new Set(timed.map((e) => e.day)).size;
  return TIME_BLOCKS.map((label, i) => {
    const values = timed.filter((e) => Math.floor(e.minute! / 240) === i).map((e) => e.value);
    if (!values.length) return { label, value: null, count: 0 };
    const total = values.reduce((a, b) => a + b, 0);
    return { label, value: total / (how === 'sum' ? loggedDays : values.length), count: values.length };
  });
}

export const meetsGoal = (value: number, field: Pick<Field, 'goal' | 'goalKind'>) =>
  field.goal !== null && (field.goalKind === 'min' ? value >= field.goal : value <= field.goal);

/** Consecutive logged days, ending today or yesterday, so the streak survives until you log today. */
export function streak(days: DayValue[], today: string): number {
  const logged = new Set(days.map((d) => d.day));
  let day = logged.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (logged.has(day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

export type Pair = { day: string; x: number; y: number };

export function pairDays(a: DayValue[], b: DayValue[]): Pair[] {
  const other = new Map(b.map((d) => [d.day, d.value]));
  return a.flatMap((d) => (other.has(d.day) ? [{ day: d.day, x: d.value, y: other.get(d.day)! }] : []));
}

export type Link = { kind: 'together' | 'opposite' | 'none'; r: number };

/** Pearson correlation. Null when fewer than 10 shared days, or when one side never changes. */
export function correlation(pairs: Pair[]): Link | null {
  if (pairs.length < 10) return null;
  const mx = mean(pairs.map((p) => p.x));
  const my = mean(pairs.map((p) => p.y));
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const p of pairs) {
    sxx += (p.x - mx) ** 2;
    syy += (p.y - my) ** 2;
    sxy += (p.x - mx) * (p.y - my);
  }
  if (sxx < 1e-12 || syy < 1e-12) return null;
  const r = Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy)));
  const t = Math.abs(r) * Math.sqrt((pairs.length - 2) / Math.max(1e-12, 1 - r * r));
  const clear = Math.abs(r) >= 0.3 && t > 2.3;
  return { r, kind: !clear ? 'none' : r > 0 ? 'together' : 'opposite' };
}
