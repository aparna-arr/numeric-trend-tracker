import { addDays, formatDay, monthLabel, weekStart } from './dates.ts';
import { mean, settledDays } from './stats.ts';
import type { Combine, DayValue } from './types.ts';

export type Period = 'week' | 'month' | 'year';

export type PeriodSummary = {
  /** First calendar day of the period. */
  start: string;
  /** Average of the daily values. For added-up fields, today counts only if it is the only day. */
  average: number;
  /** Everything added up, including today so far. */
  total: number;
  low: number;
  high: number;
  daysLogged: number;
};

export const periodStart = (day: string, period: Period) =>
  period === 'week' ? weekStart(day) : period === 'month' ? `${day.slice(0, 7)}-01` : `${day.slice(0, 4)}-01-01`;

/** One summary for each week, month or year that has entries, oldest first. */
export function summarize(days: DayValue[], period: Period, how: Combine, today: string): PeriodSummary[] {
  const groups = new Map<string, DayValue[]>();
  for (const d of days) {
    const start = periodStart(d.day, period);
    const group = groups.get(start);
    if (group) group.push(d);
    else groups.set(start, [d]);
  }
  return [...groups].map(([start, group]) => {
    const settled = settledDays(group, how, today).map((d) => d.value);
    return {
      start,
      average: mean(settled),
      total: group.reduce((sum, d) => sum + d.value, 0),
      low: Math.min(...settled),
      high: Math.max(...settled),
      daysLogged: group.length,
    };
  });
}

export function periodLabel(start: string, period: Period, today: string): string {
  if (start === periodStart(today, period)) return `This ${period}`;
  if (period === 'week') return `${formatDay(start, today)} to ${formatDay(addDays(start, 6), today)}`;
  return period === 'month' ? monthLabel(start) : start.slice(0, 4);
}

/** Short enough to sit under a column. */
export const periodTick = (start: string, period: Period) =>
  period === 'year' ? start.slice(0, 4) : period === 'month' ? monthLabel(start).slice(0, 3) : formatDay(start, start);
