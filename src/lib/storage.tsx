import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { migrate, type Db } from './db.ts';
import { desktopDb } from './desktop.ts';

const DbContext = createContext<Db | null>(null);

export function useDb(): Db {
  const db = use(DbContext);
  if (!db) throw new Error('useDb must be used inside StorageProvider');
  return db;
}

/** Opens the entries, from the app's own file on a computer and from expo-sqlite everywhere else. */
export function StorageProvider({ children }: { children: ReactNode }) {
  if (desktopDb) return <DesktopStorage db={desktopDb}>{children}</DesktopStorage>;
  return (
    <SQLiteProvider databaseName="trends.db" onInit={migrate}>
      <ExpoStorage>{children}</ExpoStorage>
    </SQLiteProvider>
  );
}

function ExpoStorage({ children }: { children: ReactNode }) {
  return <DbContext value={useSQLiteContext()}>{children}</DbContext>;
}

function DesktopStorage({ db, children }: { db: Db; children: ReactNode }) {
  const [state, setState] = useState<'opening' | 'ready' | Error>('opening');
  useEffect(() => {
    migrate(db).then(() => setState('ready'), setState);
  }, [db]);
  if (state instanceof Error) throw state;
  return state === 'ready' ? <DbContext value={db}>{children}</DbContext> : null;
}
