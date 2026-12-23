const { constants, DatabaseSync } = require('node:sqlite');

/** Opens the entries file, and offers the calls that src/lib/db.ts needs. */
function openStore(path) {
  const db = new DatabaseSync(path, { timeout: 5000 });
  // SQL comes from the page, so it is kept to this one file. VACUUM attaches an unnamed temporary database.
  db.setAuthorizer((action, name) =>
    (action === constants.SQLITE_ATTACH && name ? constants.SQLITE_DENY : constants.SQLITE_OK));
  // Each save reaches the disk before the app says it is saved.
  db.exec('PRAGMA synchronous = FULL');
  return {
    close: () => db.close(),
    calls: {
      exec: (sql) => db.exec(sql),
      run: (sql, params) => ({ lastInsertRowId: Number(db.prepare(sql).run(...params).lastInsertRowid) }),
      all: (sql, params) => db.prepare(sql).all(...params),
      /** Undoes a change that was only half made. */
      abandon: () => {
        if (db.isTransaction) db.exec('ROLLBACK');
      },
    },
  };
}

module.exports = { openStore };
