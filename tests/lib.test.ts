import assert from 'node:assert/strict';
import test from 'node:test';
import { toCsv } from '../src/lib/csv.ts';
import * as dates from '../src/lib/dates.ts';
import { formatAxis, formatNumber, niceTicks, parseNumber } from '../src/lib/numbers.ts';
import * as stats from '../src/lib/stats.ts';
import type { DayValue, Entry, Field } from '../src/lib/types.ts';

let nextId = 1;
const entry = (day: string, minute: number | null, value: number): Entry => ({
  id: nextId++, fieldId: 1, day, minute, value, note: '',
});
const series = (start: string, values: number[]): DayValue[] =>
  values.map((value, i) => ({ day: dates.addDays(start, i), value, count: 1 }));

test('date arithmetic crosses month, year, leap day and daylight saving', () => {
  assert.equal(dates.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(dates.addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(dates.daysBetween('2026-03-01', '2026-04-01'), 31);
  assert.equal(dates.weekday('2026-12-22'), 2);
  assert.equal(dates.weekStart('2026-12-27'), '2026-12-21');
  assert.equal(dates.addMonths('2026-01', -1), '2025-12');
  assert.equal(dates.monthDays('2026-02').length, 28);
});

test('typed dates and times are validated', () => {
  assert.equal(dates.parseDay('2026-2-3'), '2026-02-03');
  assert.equal(dates.parseDay('2026-02-30'), null);
  assert.equal(dates.parseTime('14:05'), 845);
  assert.equal(dates.parseTime('2:05 pm'), 845);
  assert.equal(dates.parseTime('12am'), 0);
  assert.equal(dates.parseTime('24:00'), null);
  assert.equal(dates.parseTime('13pm'), null);
  assert.equal(dates.parseTime('9'), null);
  assert.equal(dates.parseTime(dates.formatTime(5)), 5);
});

test('typed numbers accept decimal commas and thousands separators', () => {
  assert.equal(parseNumber('7,5'), 7.5);
  assert.equal(parseNumber('1,500'), 1500);
  assert.equal(parseNumber('0,500'), 0.5);
  assert.equal(parseNumber('1,234.5'), 1234.5);
  assert.equal(parseNumber('-3'), -3);
  for (const bad of ['', '-', '.', '1.2.3', 'abc', '1e5']) assert.equal(parseNumber(bad), null, bad);
});

test('number formatting and ticks', () => {
  assert.equal(formatNumber(1234.56), '1,235');
  assert.equal(formatNumber(-0.001), '0');
  assert.equal(formatAxis(12000), '12K');
  assert.deepEqual(niceTicks(0, 10), [0, 2.5, 5, 7.5, 10]);
  const flat = niceTicks(5, 5);
  assert.ok(flat[0] < 5 && flat[flat.length - 1] > 5);
});

test('daily values follow the combine rule and leave gaps empty', () => {
  const entries = [entry('2026-01-03', 900, 4), entry('2026-01-01', 1200, 3), entry('2026-01-01', 600, 1)];
  const values = (how: 'sum' | 'avg' | 'last') => stats.dailyValues(entries, how).map((d) => [d.day, d.value]);
  assert.deepEqual(values('sum'), [['2026-01-01', 4], ['2026-01-03', 4]]);
  assert.deepEqual(values('avg'), [['2026-01-01', 2], ['2026-01-03', 4]]);
  assert.deepEqual(values('last'), [['2026-01-01', 3], ['2026-01-03', 4]]);
});

test("today's unfinished total is left out of statistics, unless it is all there is", () => {
  const days = series('2026-01-01', [10, 10, 1]);
  assert.equal(stats.settledDays(days, 'sum', '2026-01-03').length, 2);
  assert.equal(stats.settledDays(days, 'avg', '2026-01-03').length, 3);
  assert.equal(stats.settledDays(days.slice(2), 'sum', '2026-01-03').length, 1);
});

test('moving average uses calendar days', () => {
  const days = [...series('2026-01-01', [10, 20]), ...series('2026-01-20', [100])];
  assert.deepEqual(stats.movingAverage(days).map((d) => d.value), [10, 15, 100]);
});

test('weekly averages group Monday to Sunday', () => {
  const weeks = stats.weeklyAverages(series('2026-12-20', [1, 3, 5])); // Sunday, Monday, Tuesday
  assert.deepEqual(weeks.map((w) => [w.day, w.value]), [['2026-12-14', 1], ['2026-12-21', 4]]);
});

test('trend finds a real slope and calls noise steady', () => {
  const up = stats.trend(series('2026-01-01', [1, 2, 3, 4, 5, 6, 7, 8]))!;
  assert.equal(up.direction, 'up');
  assert.ok(Math.abs(up.perWeek - 7) < 1e-9);
  assert.equal(stats.trend(series('2026-01-01', [5, 1, 5, 1, 5, 1, 5, 1]))!.direction, 'flat');
  assert.equal(stats.trend(series('2026-01-01', [3, 3, 3, 3, 3, 3, 3]))!.direction, 'flat');
  assert.equal(stats.trend(series('2026-01-01', [1, 2, 3])), null);
});

test('weekday and time-of-day patterns', () => {
  const weekly = series('2026-01-05', Array.from({ length: 28 }, (_, i) => (i % 7 === 5 ? 10 : 1) + (i % 2) * 0.1));
  assert.equal(stats.weekdayProfile(weekly)[5].label, 'Sat');
  assert.ok(stats.weekdayProfile(weekly)[5].value! > 9);
  assert.equal(stats.weekdaysDiffer(weekly), true);
  const noise = [...'3141592653589793238462643383'].map(Number); // digits of pi
  assert.equal(stats.weekdaysDiffer(series('2026-01-05', noise)), false);
  assert.equal(stats.weekdaysDiffer(weekly.slice(0, 10)), false);

  const entries = [entry('2026-01-01', 0, 2), entry('2026-01-02', 1439, 4), entry('2026-01-02', 1300, 2), entry('2026-01-02', null, 99)];
  assert.deepEqual(stats.timeOfDayProfile(entries, 'sum').map((b) => b.value), [1, null, null, null, null, 3]);
  assert.deepEqual(stats.timeOfDayProfile(entries, 'avg').map((b) => b.value), [2, null, null, null, null, 3]);
});

test('streak survives until today is logged', () => {
  const days = series('2026-01-01', [1, 1, 1]);
  assert.equal(stats.streak(days, '2026-01-03'), 3);
  assert.equal(stats.streak(days, '2026-01-04'), 3);
  assert.equal(stats.streak(days, '2026-01-05'), 0);
});

test('correlation needs shared days and variation', () => {
  const a = series('2026-01-01', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  const link = (b: DayValue[]) => stats.correlation(stats.pairDays(a, b));
  assert.equal(link(a)!.kind, 'together');
  assert.equal(link(a.map((d) => ({ ...d, value: -d.value })))!.kind, 'opposite');
  assert.equal(link(series('2026-01-01', [5, 1, 5, 1, 5, 1, 5, 1, 5, 1]))!.kind, 'none');
  assert.equal(link(series('2026-01-05', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])), null);
  assert.equal(link(a.map((d) => ({ ...d, value: 4 }))), null);
});

test('csv quotes awkward text', () => {
  const field = { id: 1, name: 'Tea, green', unit: 'cups' } as Field;
  const csv = toCsv([field], [{ ...entry('2026-01-01', 65, 1.5), note: 'said "hi"' }]);
  assert.equal(csv, 'field,unit,date,time,value,note\r\n"Tea, green",cups,2026-01-01,01:05,1.5,"said ""hi"""\r\n');
});
