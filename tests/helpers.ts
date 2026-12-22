import { DatabaseSync } from 'node:sqlite';
import type { Db } from '../src/lib/db.ts';

export function memoryDb(): Db {
  const raw = new DatabaseSync(':memory:');
  return {
    execAsync: async (sql) => raw.exec(sql),
    runAsync: async (sql, params) => ({ lastInsertRowId: Number(raw.prepare(sql).run(...params).lastInsertRowid) }),
    getAllAsync: async <T>(sql: string, params: (string | number | null)[]) => raw.prepare(sql).all(...params) as T[],
    withTransactionAsync: async (task) => {
      raw.exec('BEGIN');
      try {
        await task();
        raw.exec('COMMIT');
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    },
  };
}
