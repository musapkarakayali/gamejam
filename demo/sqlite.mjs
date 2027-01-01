import init from "sql.js/dist/sql-wasm-browser.js";
import url from "sql.js/dist/sql-wasm-browser.wasm?url";
export const ready = init({ locateFile: () => url });
// Only the synchronous SQLite calls used by the shared application store.
export class DatabaseSync {
  constructor(sql) {
    this.sql = sql;
    this.exec("PRAGMA foreign_keys=ON");
  }
  exec(text) {
    this.sql.exec(text);
  }
  close() {
    this.sql.close();
  }
  prepare(text) {
    const db = this.sql;
    function all(...args) {
      const stmt = db.prepare(text);
      try {
        stmt.bind(args);
        const rows = [];
        while (stmt.step()) rows.push(stmt.getAsObject());
        return rows;
      } finally {
        stmt.free();
      }
    }
    return {
      all,
      get: (...args) => all(...args)[0],
      run(...args) {
        db.run(text, args);
        return {
          lastInsertRowid: db.exec("SELECT last_insert_rowid()")[0]
            .values[0][0],
        };
      },
    };
  }
}
