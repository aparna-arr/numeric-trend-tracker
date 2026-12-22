import { addDays } from './dates.ts';

export type Range = '7' | '30' | '90' | '365' | 'all';

export const RANGES: { value: Range; label: string }[] = [
  { value: '7', label: '7D' },
  { value: '30', label: '30D' },
  { value: '90', label: '90D' },
  { value: '365', label: '1Y' },
  { value: 'all', label: 'All' },
];

export const rangeStart = (range: Range, today: string, firstDay: string) =>
  range === 'all' ? firstDay : addDays(today, 1 - Number(range));

export const rangeName = (range: Range) =>
  range === 'all' ? 'all time' : range === '365' ? 'last year' : `last ${range} days`;
