import type { Db } from './db.ts';

type Params = Parameters<Db['runAsync']>[1];

type Bridge = {
  exec(sql: string): Promise<void>;
  run(sql: string, params: Params): Promise<{ lastInsertRowId: number }>;
  all(sql: string, params: Params): Promise<unknown[]>;
};

/** Present only in the Windows and Mac app, where desktop/preload.cjs supplies it. */
const bridge = (globalThis as { trendDesktop?: Bridge }).trendDesktop;

export const onDesktop = !!bridge;

/** The app's own file on the computer, instead of browser storage. */
export const desktopDb: Db | null = bridge
  ? {
      execAsync: (sql) => bridge.exec(sql),
      runAsync: (sql, params) => bridge.run(sql, params),
      getAllAsync: <T,>(sql: string, params: Params) => bridge.all(sql, params) as Promise<T[]>,
      withTransactionAsync: async (task) => {
        await bridge.exec('BEGIN');
        try {
          await task();
          await bridge.exec('COMMIT');
        } catch (e) {
          await bridge.exec('ROLLBACK');
          throw e;
        }
      },
    }
  : null;
