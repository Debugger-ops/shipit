/**
 * Test-only stand-in for better-sqlite3 built on Node's built-in node:sqlite,
 * so the suite runs anywhere without compiling a native module.
 * Implements just the surface lib/db.ts uses.
 */
import { createRequire } from "node:module";

// Loaded via require so bundlers/typecheckers do not need node:sqlite typings (Node >= 22.5).
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as { DatabaseSync: new (p: string) => any };

type Params = unknown[];
export default class Database {
  private db: any;
  constructor(path: string) { this.db = new DatabaseSync(path); }
  exec(sql: string) { this.db.exec(sql); return this; }
  prepare(sql: string) {
    const st = this.db.prepare(sql);
    const wrap = <T>(fn: () => T): T => {
      try { return fn(); } catch (e) {
        const err = e as Error & { code?: string };
        if (/UNIQUE constraint failed/.test(err.message)) err.code = "SQLITE_CONSTRAINT_UNIQUE";
        throw err;
      }
    };
    return {
      get: (...a: Params) => wrap(() => st.get(...(a as never[]))),
      all: (...a: Params) => wrap(() => st.all(...(a as never[]))),
      run: (...a: Params) => wrap(() => { const r = st.run(...(a as never[])); return { changes: Number(r.changes), lastInsertRowid: r.lastInsertRowid }; }),
    };
  }
  pragma(s: string, opts?: { simple?: boolean }) {
    const rows = this.db.prepare(`PRAGMA ${s}`).all() as Record<string, unknown>[];
    return opts?.simple ? (rows.length ? Object.values(rows[0])[0] : undefined) : rows;
  }
  transaction<A extends unknown[], R>(fn: (...a: A) => R) {
    return (...a: A): R => {
      this.db.exec("BEGIN");
      try { const r = fn(...a); this.db.exec("COMMIT"); return r; } catch (e) { this.db.exec("ROLLBACK"); throw e; }
    };
  }
  close() { this.db.close(); }
}
