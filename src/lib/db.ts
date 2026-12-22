import type { Backup } from './backup.ts';
import type { Entry, EntryInput, Field, FieldInput } from './types.ts';

type Param = string | number | null;

/** The part of expo-sqlite this app uses. Tests supply the same shape on top of node:sqlite. */
export interface Db {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: Param[]): Promise<{ lastInsertRowId: number }>;
  getAllAsync<T>(sql: string, params: Param[]): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

const LATEST = 1;

export async function migrate(db: Db): Promise<void> {
  const [{ user_version: version }] = await db.getAllAsync<{ user_version: number }>('PRAGMA user_version', []);
  if (version >= LATEST) return;
  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      CREATE TABLE fields (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        unit TEXT NOT NULL,
        color INTEGER NOT NULL,
        combine TEXT NOT NULL CHECK (combine IN ('sum', 'avg', 'last')),
        timed INTEGER NOT NULL,
        goal REAL,
        goalKind TEXT NOT NULL CHECK (goalKind IN ('min', 'max')),
        sample INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        fieldId INTEGER NOT NULL REFERENCES fields (id),
        day TEXT NOT NULL,
        minute INTEGER,
        value REAL NOT NULL,
        note TEXT NOT NULL DEFAULT ''
      );
      CREATE INDEX entries_by_field_day ON entries (fieldId, day);
      PRAGMA user_version = ${LATEST};
    `);
  });
}

type FieldRow = Omit<Field, 'timed' | 'sample'> & { timed: number; sample: number };

export async function loadFields(db: Db): Promise<Field[]> {
  const rows = await db.getAllAsync<FieldRow>('SELECT * FROM fields ORDER BY id', []);
  return rows.map((r) => ({ ...r, timed: !!r.timed, sample: !!r.sample }));
}

export const loadEntries = (db: Db) => db.getAllAsync<Entry>('SELECT * FROM entries ORDER BY day, id', []);

const fieldParams = (f: FieldInput): Param[] => [
  f.name, f.unit, f.color, f.combine, f.timed ? 1 : 0, f.goal, f.goalKind,
];

export async function insertField(db: Db, f: FieldInput, sample = false): Promise<number> {
  const result = await db.runAsync(
    'INSERT INTO fields (name, unit, color, combine, timed, goal, goalKind, sample) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [...fieldParams(f), sample ? 1 : 0],
  );
  return result.lastInsertRowId;
}

export async function updateField(db: Db, id: number, f: FieldInput): Promise<void> {
  await db.runAsync(
    'UPDATE fields SET name = ?, unit = ?, color = ?, combine = ?, timed = ?, goal = ?, goalKind = ? WHERE id = ?',
    [...fieldParams(f), id],
  );
}

export async function deleteField(db: Db, id: number): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM entries WHERE fieldId = ?', [id]);
    await db.runAsync('DELETE FROM fields WHERE id = ?', [id]);
  });
}

export async function deleteSamples(db: Db): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM entries WHERE fieldId IN (SELECT id FROM fields WHERE sample = 1)', []);
    await db.runAsync('DELETE FROM fields WHERE sample = 1', []);
  });
}

async function deleteEverything(db: Db): Promise<void> {
  await db.runAsync('DELETE FROM entries', []);
  await db.runAsync('DELETE FROM fields', []);
}

/** Overwrites the deleted rows on disk instead of only marking their space as free. */
export async function eraseAll(db: Db): Promise<void> {
  await db.execAsync('PRAGMA secure_delete = ON');
  await db.withTransactionAsync(() => deleteEverything(db));
  await db.execAsync('VACUUM');
}

/** Swaps all data for a backup's, or changes nothing if any part fails. */
export async function restoreBackup(db: Db, backup: Backup): Promise<void> {
  await db.withTransactionAsync(async () => {
    await deleteEverything(db);
    const ids: number[] = [];
    for (const f of backup.fields) ids.push(await insertField(db, f, f.sample));
    await insertEntries(db, backup.entries.map((e) => ({ ...e, fieldId: ids[e.fieldId] })));
  });
}

export async function insertEntries(db: Db, entries: EntryInput[]): Promise<void> {
  // Several rows per statement keeps bulk inserts fast; 100 rows stays well under SQLite's parameter limit.
  for (let i = 0; i < entries.length; i += 100) {
    const batch = entries.slice(i, i + 100);
    await db.runAsync(
      `INSERT INTO entries (fieldId, day, minute, value, note) VALUES ${batch.map(() => '(?, ?, ?, ?, ?)').join(', ')}`,
      batch.flatMap((e) => [e.fieldId, e.day, e.minute, e.value, e.note]),
    );
  }
}

export async function updateEntry(db: Db, id: number, e: EntryInput): Promise<void> {
  await db.runAsync('UPDATE entries SET fieldId = ?, day = ?, minute = ?, value = ?, note = ? WHERE id = ?', [
    e.fieldId, e.day, e.minute, e.value, e.note, id,
  ]);
}

export async function deleteEntry(db: Db, id: number): Promise<void> {
  await db.runAsync('DELETE FROM entries WHERE id = ?', [id]);
}
