import assert from 'node:assert/strict';
import test from 'node:test';
import * as store from '../src/lib/db.ts';
import { addSampleData } from '../src/lib/sample.ts';
import * as stats from '../src/lib/stats.ts';
import type { FieldInput } from '../src/lib/types.ts';
import { memoryDb } from './helpers.ts';

const water: FieldInput = {
  name: 'Water', unit: 'ml', color: 0, combine: 'sum', timed: true, goal: 2000, goalKind: 'min',
};

async function freshDb() {
  const db = memoryDb();
  await store.migrate(db);
  await store.migrate(db); // running again must be harmless
  return db;
}

test('fields and entries round-trip, update and delete', async () => {
  const db = await freshDb();
  const id = await store.insertField(db, water);
  const other = await store.insertField(db, { ...water, name: "O'Hara", goal: null, timed: false });
  await store.updateField(db, id, { ...water, goal: 2500 });
  const fields = await store.loadFields(db);
  assert.deepEqual({ ...fields[0] }, { ...water, goal: 2500, id, sample: false });
  assert.equal(fields[1].timed, false);

  await store.insertEntries(db, [
    { fieldId: id, day: '2026-01-01', minute: null, value: 1.25, note: 'x' },
    { fieldId: other, day: '2026-01-01', minute: 60, value: 2, note: '' },
  ]);
  const [first] = await store.loadEntries(db);
  await store.updateEntry(db, first.id, { ...first, value: 9 });
  assert.equal((await store.loadEntries(db))[0].value, 9);

  await store.deleteField(db, id);
  assert.deepEqual((await store.loadEntries(db)).map((e) => e.fieldId), [other]);
  await store.deleteEntry(db, (await store.loadEntries(db))[0].id);
  assert.equal((await store.loadEntries(db)).length, 0);
});

test('sample data has the patterns the charts are meant to show, and removes cleanly', async () => {
  const db = await freshDb();
  const mine = await store.insertField(db, water);
  await store.insertEntries(db, [{ fieldId: mine, day: '2026-01-01', minute: 1, value: 1, note: '' }]);
  await addSampleData(db, '2026-12-22', 600);

  const fields = await store.loadFields(db);
  const entries = await store.loadEntries(db);
  const daily = (name: string) => {
    const f = fields.find((x) => x.sample && x.name === name)!;
    return stats.dailyValues(entries.filter((e) => e.fieldId === f.id), f.combine);
  };
  assert.equal(stats.trend(daily('Weight'))!.direction, 'down');
  assert.equal(stats.correlation(stats.pairDays(daily('Sleep'), daily('Mood')))!.kind, 'together');
  assert.ok(entries.every((e) => e.day < '2026-12-22' || e.minute === null || e.minute <= 600));

  await store.deleteSamples(db);
  assert.deepEqual((await store.loadFields(db)).map((f) => f.id), [mine]);
  assert.equal((await store.loadEntries(db)).length, 1);
});
