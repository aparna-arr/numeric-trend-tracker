import { parseDay } from './dates.ts';
import type { Entry, EntryInput, Field, FieldInput } from './types.ts';

export type Backup = { fields: (FieldInput & { sample: boolean })[]; entries: EntryInput[] };

const APP = 'trend-tracker';

/** In a backup, an entry's fieldId is the position of its field in the list. */
export function toBackup(fields: Field[], entries: Entry[]): string {
  const position = new Map(fields.map((f, i) => [f.id, i]));
  return JSON.stringify({
    app: APP,
    version: 1,
    fields: fields.map(({ id: _id, ...f }) => f),
    entries: entries.map(({ id: _id, ...e }) => ({ ...e, fieldId: position.get(e.fieldId)! })),
  });
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max;
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isWhole = (v: unknown, min: number, max: number): v is number =>
  isNumber(v) && Number.isInteger(v) && v >= min && v <= max;

/** Reads a decrypted backup. Every value is checked before it reaches the database, and unknown ones are dropped. */
export function parseBackup(text: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('this is not a Trend Tracker backup.');
  }
  if (!isObject(raw) || raw.app !== APP) throw new Error('this is not a Trend Tracker backup.');
  if (raw.version !== 1) throw new Error('this backup was made by a newer version of the app.');
  if (!Array.isArray(raw.fields) || !Array.isArray(raw.entries) || raw.fields.length > 1000) throw damaged();

  const fields = raw.fields.map((f): Backup['fields'][number] => {
    if (
      !isObject(f) || !isText(f.name, 200) || !f.name.trim() || !isText(f.unit, 100) || !isWhole(f.color, 0, 7) ||
      (f.combine !== 'sum' && f.combine !== 'avg' && f.combine !== 'last') || typeof f.timed !== 'boolean' || typeof f.sample !== 'boolean' ||
      (f.goal !== null && !isNumber(f.goal)) || (f.goalKind !== 'min' && f.goalKind !== 'max')
    ) throw damaged();
    return { name: f.name, unit: f.unit, color: f.color, combine: f.combine, timed: f.timed, goal: f.goal, goalKind: f.goalKind, sample: f.sample };
  });
  const entries = raw.entries.map((e): EntryInput => {
    if (
      !isObject(e) || !isWhole(e.fieldId, 0, fields.length - 1) || !isText(e.day, 10) || parseDay(e.day) !== e.day ||
      (e.minute !== null && !isWhole(e.minute, 0, 1439)) || !isNumber(e.value) || !isText(e.note, 5000)
    ) throw damaged();
    return { fieldId: e.fieldId, day: e.day, minute: e.minute, value: e.value, note: e.note };
  });
  return { fields, entries };
}

const damaged = () => new Error('the backup is damaged. Nothing was changed.');
