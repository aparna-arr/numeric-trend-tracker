import assert from 'node:assert/strict';
import test from 'node:test';
import { parseBackup, toBackup } from '../src/lib/backup.ts';
import { toCsv } from '../src/lib/csv.ts';
import * as store from '../src/lib/db.ts';
import { addSampleData } from '../src/lib/sample.ts';
import type { Field } from '../src/lib/types.ts';
import { memoryDb } from './helpers.ts';

async function filledDb() {
  const db = memoryDb();
  await store.migrate(db);
  await addSampleData(db, '2026-12-22', 1200);
  return db;
}
const snapshot = async (db: store.Db) => toBackup(await store.loadFields(db), await store.loadEntries(db));

test('a backup restores everything, replacing what was there', async () => {
  const source = await filledDb();
  const text = await snapshot(source);
  const target = await filledDb();
  await store.deleteEntry(target, 1);
  await store.restoreBackup(target, parseBackup(text));
  assert.equal(await snapshot(target), text);
});

test('erase leaves nothing behind', async () => {
  const db = await filledDb();
  await store.eraseAll(db);
  assert.deepEqual(parseBackup(await snapshot(db)), { fields: [], entries: [] });
});

test('unsafe or damaged backup files are refused', async () => {
  const good = JSON.parse(await snapshot(await filledDb()));
  const broken = (change: (b: any) => void) => {
    const copy = structuredClone(good);
    change(copy);
    return () => parseBackup(JSON.stringify(copy));
  };
  assert.throws(() => parseBackup('not json'));
  assert.throws(() => parseBackup('null'));
  assert.throws(broken((b) => { b.app = 'other'; }));
  assert.throws(broken((b) => { b.version = 2; }), /newer/);
  assert.throws(broken((b) => { b.fields[0].combine = 'x'; }));
  assert.throws(broken((b) => { b.fields[0].color = 99; }));
  assert.throws(broken((b) => { b.fields[0].name = { toString: 1 }; }));
  assert.throws(broken((b) => { b.entries[0].fieldId = 50; }));
  assert.throws(broken((b) => { b.entries[0].day = '2026-02-30'; }));
  assert.throws(broken((b) => { b.entries[0].value = '1'; }));
  assert.throws(broken((b) => { b.entries[0].minute = 1440; }));
});

test('extra values in a backup file are dropped', async () => {
  const raw = JSON.parse(await snapshot(await filledDb()));
  raw.fields[0].extra = 'x';
  assert.equal('extra' in parseBackup(JSON.stringify(raw)).fields[0], false);
});

test('csv text cannot run as a spreadsheet formula, and negative numbers stay numbers', () => {
  const field = { id: 1, name: '=HYPERLINK("x")', unit: '' } as Field;
  const csv = toCsv([field], [{ id: 1, fieldId: 1, day: '2026-01-01', minute: null, value: -2, note: '@cmd' }]);
  assert.equal(csv.split('\r\n')[1], `"'=HYPERLINK(""x"")",,2026-01-01,,-2,'@cmd`);
});
