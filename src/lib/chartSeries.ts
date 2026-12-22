import { addDays, daysBetween, weekStart } from './dates.ts';
import { inRange, movingAverage, settledDays, weeklyAverages } from './stats.ts';
import type { DayValue, Field } from './types.ts';

/** Picks the form that suits a field and period: daily detail for short spans, weekly averages for long ones. */
export function chartSeries(field: Field, all: DayValue[], start: string, today: string) {
  const kind: 'bar' | 'line' = field.combine === 'sum' ? 'bar' : 'line';
  const length = daysBetween(start, today) + 1;
  if (length > (kind === 'bar' ? 45 : 120)) {
    const from = weekStart(start);
    return { kind, start: from, end: addDays(weekStart(today), 6), days: weeklyAverages(settledDays(inRange(all, from, today), field.combine, today)), weekly: true };
  }
  // Reach back six days so the first averages on screen are full ones.
  const average = kind === 'line' && length > 7
    ? inRange(movingAverage(inRange(all, addDays(start, -6), today)), start, today)
    : undefined;
  return { kind, start, end: today, days: inRange(all, start, today), average, weekly: false };
}
