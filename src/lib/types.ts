/** How several entries on the same day become that day's single value. */
export type Combine = 'sum' | 'avg' | 'last';

export type FieldInput = {
  name: string;
  unit: string;
  /** Index into the colour palette. */
  color: number;
  combine: Combine;
  /** Whether entries carry a time of day, or only a date. */
  timed: boolean;
  goal: number | null;
  /** 'min' = reach at least the goal, 'max' = stay at or under it. */
  goalKind: 'min' | 'max';
};

export type Field = FieldInput & { id: number; sample: boolean };

export type EntryInput = {
  fieldId: number;
  /** Local calendar day, YYYY-MM-DD. Stored as text so travel never moves an entry to another day. */
  day: string;
  /** Minutes after local midnight, or null when no time was recorded. */
  minute: number | null;
  value: number;
  note: string;
};

export type Entry = EntryInput & { id: number };

export type DayValue = { day: string; value: number; count: number };
