import Database from "better-sqlite3";

const g = globalThis as unknown as { __db?: Database.Database };

/** Ordered, append-only migrations. `PRAGMA user_version` records how many have run. */
const MIGRATIONS: ((db: Database.Database) => void)[] = [
  // 1: original schema
  (db) => db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      branch TEXT NOT NULL DEFAULT '',
      college TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      github TEXT NOT NULL DEFAULT '',
      is_public INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS enrollments (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      slug TEXT NOT NULL,
      repo_url TEXT NOT NULL DEFAULT '',
      demo_url TEXT NOT NULL DEFAULT '',
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, slug)
    );
    CREATE TABLE IF NOT EXISTS progress (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      slug TEXT NOT NULL,
      idx INTEGER NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      done_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, slug, idx)
    );`),
  // 2: GitHub verification columns + indexes + per-user "pinned" flag
  (db) => {
    const cols = (db.prepare("PRAGMA table_info(enrollments)").all() as { name: string }[]).map((c) => c.name);
    const add = (name: string, ddl: string) => { if (!cols.includes(name)) db.exec(`ALTER TABLE enrollments ADD COLUMN ${name} ${ddl}`); };
    add("repo_verified_at", "TEXT");
    add("repo_pushed_at", "TEXT");
    add("repo_stars", "INTEGER NOT NULL DEFAULT 0");
    add("repo_lang", "TEXT NOT NULL DEFAULT ''");
    db.exec(`
      CREATE INDEX IF NOT EXISTS idx_progress_user ON progress(user_id, done_at);
      CREATE INDEX IF NOT EXISTS idx_enrollments_user ON enrollments(user_id);
    `);
  },
];

export function migrate(db: Database.Database) {
  const current = db.pragma("user_version", { simple: true }) as number;
  for (let v = current; v < MIGRATIONS.length; v++) {
    db.transaction(() => { MIGRATIONS[v](db); db.pragma(`user_version = ${v + 1}`); })();
  }
}

export function openDb(path: string) {
  const db = new Database(path);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  migrate(db);
  return db;
}

export const db = () => (g.__db ??= openDb(process.env.DATABASE_PATH || "./shipit.db"));

export type User = {
  id: number; username: string; display_name: string; branch: string;
  college: string; bio: string; github: string; is_public: number; created_at: string;
};
export type Enrollment = {
  slug: string; repo_url: string; demo_url: string; started_at: string;
  repo_verified_at: string | null; repo_pushed_at: string | null; repo_stars: number; repo_lang: string;
};
export type Progress = { slug: string; idx: number; note: string; done_at: string };

const USER_COLS = "id, username, display_name, branch, college, bio, github, is_public, created_at";
const ENR_COLS = "slug, repo_url, demo_url, started_at, repo_verified_at, repo_pushed_at, repo_stars, repo_lang";

export const getUserByName = (u: string) =>
  db().prepare(`SELECT ${USER_COLS} FROM users WHERE username = ?`).get(u) as User | undefined;
export const getUserById = (id: number) =>
  db().prepare(`SELECT ${USER_COLS} FROM users WHERE id = ?`).get(id) as User | undefined;
export const getEnrollments = (uid: number) =>
  db().prepare(`SELECT ${ENR_COLS} FROM enrollments WHERE user_id = ? ORDER BY started_at DESC`).all(uid) as Enrollment[];
export const getEnrollment = (uid: number, slug: string) =>
  db().prepare(`SELECT ${ENR_COLS} FROM enrollments WHERE user_id = ? AND slug = ?`).get(uid, slug) as Enrollment | undefined;
export const getProgress = (uid: number) =>
  db().prepare("SELECT slug, idx, note, done_at FROM progress WHERE user_id = ? ORDER BY done_at").all(uid) as Progress[];
export const getProjectProgress = (uid: number, slug: string) =>
  db().prepare("SELECT slug, idx, note, done_at FROM progress WHERE user_id = ? AND slug = ?").all(uid, slug) as Progress[];
export const getPublicUsernames = () =>
  (db().prepare("SELECT username FROM users WHERE is_public = 1 ORDER BY id").all() as { username: string }[]).map((r) => r.username);
/** How many people have started / finished each project (public social proof). */
export const enrollmentCounts = () =>
  Object.fromEntries((db().prepare("SELECT slug, COUNT(*) c FROM enrollments GROUP BY slug").all() as { slug: string; c: number }[]).map((r) => [r.slug, r.c])) as Record<string, number>;
