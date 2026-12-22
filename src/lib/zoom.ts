import { addDays, daysBetween } from './dates.ts';

/** The days a chart shows, both ends included. */
export type Span = { start: string; end: string };

const SHORTEST = 3;

export const spanLength = (s: Span) => daysBetween(s.start, s.end) + 1;

/** Moves a span back inside the limits, keeping its length when it fits. */
function clamp(start: string, length: number, limits: Span): Span {
  const fits = Math.min(Math.max(length, SHORTEST), Math.max(SHORTEST, spanLength(limits)));
  let end = addDays(start, fits - 1);
  if (end > limits.end) end = limits.end;
  if (addDays(end, 1 - fits) < limits.start) end = addDays(limits.start, fits - 1);
  return { start: addDays(end, 1 - fits), end };
}

/** Changes how many days show. `anchor` is the place that stays still: 0 is the left edge, 1 the right. */
export function zoom(span: Span, factor: number, anchor: number, limits: Span): Span {
  const before = spanLength(span);
  let length = Math.round(before * factor);
  if (length === before && factor !== 1) length += factor > 1 ? 1 : -1;
  length = Math.min(Math.max(length, SHORTEST), Math.max(SHORTEST, spanLength(limits)));
  return clamp(addDays(span.start, Math.round((before - length) * anchor)), length, limits);
}

export const pan = (span: Span, days: number, limits: Span) => clamp(addDays(span.start, days), spanLength(span), limits);
