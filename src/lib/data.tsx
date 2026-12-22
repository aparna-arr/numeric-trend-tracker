import { useSQLiteContext } from 'expo-sqlite';
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import type { Backup } from './backup.ts';
import { nowMinute, today as currentDay } from './dates.ts';
import * as store from './db.ts';
import { addSampleData } from './sample.ts';
import { dailyValues } from './stats.ts';
import type { DayValue, Entry, EntryInput, Field, FieldInput } from './types.ts';

type Data = {
  today: string;
  fields: Field[];
  entriesOf(fieldId: number): Entry[];
  dailyOf(fieldId: number): DayValue[];
  findEntry(id: number): Entry | undefined;
  allEntries: Entry[];
  saveField(input: FieldInput, id?: number): Promise<number>;
  removeField(id: number): Promise<void>;
  saveEntry(input: EntryInput, id?: number): Promise<void>;
  removeEntry(id: number): Promise<void>;
  addSamples(): Promise<void>;
  removeSamples(): Promise<void>;
  restore(backup: Backup): Promise<void>;
  eraseAll(): Promise<void>;
};

const DataContext = createContext<Data | null>(null);

export function useData(): Data {
  const data = use(DataContext);
  if (!data) throw new Error('useData must be used inside DataProvider');
  return data;
}

/** Re-reads the date when the app comes back to the front and when midnight passes. */
function useToday(): string {
  const [day, setDay] = useState(currentDay);
  useEffect(() => {
    const check = () => setDay(currentDay());
    const listener = AppState.addEventListener('change', check);
    const timer = setInterval(check, 30_000);
    return () => {
      listener.remove();
      clearInterval(timer);
    };
  }, []);
  return day;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const today = useToday();
  const [state, setState] = useState<{ fields: Field[]; entries: Entry[] } | null>(null);

  const reload = useCallback(async () => {
    const fields = await store.loadFields(db);
    const entries = await store.loadEntries(db);
    setState({ fields, entries });
  }, [db]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const data = useMemo<Data | null>(() => {
    if (!state) return null;
    const { fields, entries } = state;
    const byField = new Map<number, Entry[]>(fields.map((f) => [f.id, []]));
    for (const e of entries) byField.get(e.fieldId)?.push(e);
    const daily = new Map(fields.map((f) => [f.id, dailyValues(byField.get(f.id)!, f.combine)]));

    const then = async <T,>(work: Promise<T>): Promise<T> => {
      const result = await work;
      await reload();
      return result;
    };
    return {
      today,
      fields,
      allEntries: entries,
      entriesOf: (id) => byField.get(id) ?? [],
      dailyOf: (id) => daily.get(id) ?? [],
      findEntry: (id) => entries.find((e) => e.id === id),
      saveField: (input, id) =>
        then(id === undefined ? store.insertField(db, input) : store.updateField(db, id, input).then(() => id)),
      removeField: (id) => then(store.deleteField(db, id)),
      saveEntry: (input, id) => then(id === undefined ? store.insertEntries(db, [input]) : store.updateEntry(db, id, input)),
      removeEntry: (id) => then(store.deleteEntry(db, id)),
      addSamples: () => then(addSampleData(db, today, nowMinute())),
      removeSamples: () => then(store.deleteSamples(db)),
      restore: (backup) => then(store.restoreBackup(db, backup)),
      eraseAll: () => then(store.eraseAll(db)),
    };
  }, [db, state, today, reload]);

  return data && <DataContext value={data}>{children}</DataContext>;
}
