import assert from 'node:assert/strict';
import test from 'node:test';
import { addDays } from '../src/lib/dates.ts';
import { periodLabel, periodTick, summarize } from '../src/lib/periods.ts';
import type { DayValue } from '../src/lib/types.ts';
import { pan, spanLength, zoom } from '../src/lib/zoom.ts';

const series = (start: string, values: number[]): DayValue[] =>
  values.map((value, i) => ({ day: addDays(start, i), value, count: 1 }));

test('summaries group by Monday week, calendar month and year', () => {
  const days = series('2026-12-27', [1, 3, 5, 7, 9, 11]); // Sunday to Friday, 2027-01-01
  const weeks = summarize(days, 'week', 'avg', '2027-01-01');
  assert.deepEqual(weeks.map((w) => [w.start, w.average, w.daysLogged]), [['2026-12-21', 1, 1], ['2026-12-28', 7, 5]]);
  assert.deepEqual(summarize(days, 'month', 'avg', '2027-01-01').map((m) => [m.start, m.average]), [['2026-12-01', 5], ['2027-01-01', 11]]);
  assert.deepEqual(summarize(days, 'year', 'avg', '2027-01-01').map((y) => [y.start, y.low, y.high]), [['2026-01-01', 1, 9], ['2027-01-01', 11, 11]]);
});

test('an unfinished day counts in the total but not in the average of an added-up field', () => {
  const [week] = summarize(series('2026-12-21', [10, 20, 1]), 'week', 'sum', '2026-12-23');
  assert.deepEqual([week.total, week.average, week.low, week.daysLogged], [31, 15, 10, 3]);
  const [onlyToday] = summarize(series('2026-12-21', [4]), 'week', 'sum', '2026-12-21');
  assert.equal(onlyToday.average, 4);
});

test('periods are named plainly', () => {
  assert.equal(periodLabel('2026-12-21', 'week', '2026-12-22'), 'This week');
  assert.equal(periodLabel('2026-12-14', 'week', '2026-12-22'), 'Dec 14 to Dec 20');
  assert.equal(periodLabel('2026-11-01', 'month', '2026-12-22'), 'Nov 2026');
  assert.equal(periodTick('2025-12-29', 'week'), 'Dec 29');
});

const limits = { start: '2026-01-01', end: '2026-12-22' };

test('zooming keeps the anchored edge, always moves, and stays inside the limits', () => {
  const month = { start: '2026-11-23', end: '2026-12-22' };
  assert.deepEqual(zoom(month, 0.5, 1, limits), { start: '2026-12-08', end: '2026-12-22' });
  assert.deepEqual(zoom(month, 0.5, 0, limits), { start: '2026-11-23', end: '2026-12-07' });
  assert.deepEqual(zoom(month, 100, 0.5, limits), limits);
  assert.equal(spanLength(zoom(month, 0.0001, 0.5, limits)), 3);
  assert.equal(spanLength(zoom({ start: '2026-12-19', end: '2026-12-22' }, 0.99, 1, limits)), 3);
  // A brand-new field has less history than the closest zoom.
  assert.deepEqual(zoom({ start: '2026-12-22', end: '2026-12-22' }, 1, 1, { start: '2026-12-22', end: '2026-12-22' }), { start: '2026-12-22', end: '2026-12-24' });
});

test('moving stops at both ends without changing how many days show', () => {
  const week = { start: '2026-12-10', end: '2026-12-16' };
  assert.deepEqual(pan(week, 30, limits), { start: '2026-12-16', end: '2026-12-22' });
  assert.deepEqual(pan(week, -999, limits), { start: '2026-01-01', end: '2026-01-07' });
});
