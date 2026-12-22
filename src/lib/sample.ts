import { addDays, weekday } from './dates.ts';
import { insertEntries, insertField, type Db } from './db.ts';
import type { EntryInput, FieldInput } from './types.ts';

/** Small seeded generator, so the sample always looks the same. */
function random(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const SAMPLE_FIELDS: FieldInput[] = [
  { name: 'Water', unit: 'ml', color: 0, combine: 'sum', timed: true, goal: 2000, goalKind: 'min' },
  { name: 'Mood', unit: '/ 10', color: 1, combine: 'avg', timed: true, goal: null, goalKind: 'min' },
  { name: 'Weight', unit: 'kg', color: 2, combine: 'last', timed: true, goal: null, goalKind: 'min' },
  { name: 'Sleep', unit: 'hours', color: 6, combine: 'last', timed: false, goal: 7.5, goalKind: 'min' },
];

export async function addSampleData(db: Db, today: string, nowMinute: number): Promise<void> {
  const rand = random(42);
  const noise = (size: number) => (rand() + rand() + rand() - 1.5) * size;
  const round = (n: number, step: number) => +(Math.round(n / step) * step).toFixed(2);

  await db.withTransactionAsync(async () => {
    const ids: number[] = [];
    for (const f of SAMPLE_FIELDS) ids.push(await insertField(db, f, true));
    const [water, mood, weight, sleep] = ids;
    const entries: EntryInput[] = [];

    for (let ago = 180; ago >= 0; ago--) {
      const day = addDays(today, -ago);
      const weekend = weekday(day) === 0 || weekday(day) === 6;
      const add = (fieldId: number, minute: number | null, value: number) => {
        if (ago > 0 || minute === null || minute <= nowMinute) entries.push({ fieldId, day, minute, value, note: '' });
      };

      const slept = round(Math.min(10, Math.max(4, 7 + (weekend ? 0.9 : 0) + noise(1.8))), 0.25);
      add(sleep, null, slept);
      if (rand() > 0.15) add(weight, 7 * 60 + Math.floor(rand() * 40), round(74.5 + ago * 0.014 + noise(0.7), 0.1));
      for (const hour of [8, 11, 13, 16, 19, 21]) {
        if (rand() > (weekend ? 0.35 : 0.12)) add(water, hour * 60 + Math.floor(rand() * 60), rand() > 0.6 ? 500 : 350);
      }
      for (const hour of [9, 14, 20]) {
        if (rand() > 0.25) {
          const feeling = 6 + (slept - 7) * 0.9 + (hour === 14 ? -0.7 : 0.3) + noise(1.6);
          add(mood, hour * 60 + Math.floor(rand() * 60), Math.min(10, Math.max(1, Math.round(feeling))));
        }
      }
    }
    await insertEntries(db, entries);
  });
}
