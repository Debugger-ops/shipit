import { describe, expect, it } from "vitest";
import Database from "better-sqlite3";
import { migrate, openDb } from "@/lib/db";

const cols = (db: Database.Database, t: string) => (db.prepare(`PRAGMA table_info(${t})`).all() as { name: string }[]).map((c) => c.name);

describe("migrations", () => {
  it("builds the full schema on a fresh database", () => {
    const db = openDb(":memory:");
    expect(db.pragma("user_version", { simple: true })).toBe(2);
    expect(cols(db, "enrollments")).toEqual(expect.arrayContaining(["repo_verified_at", "repo_pushed_at", "repo_stars", "repo_lang"]));
  });
  it("upgrades an existing v1 database without losing data", () => {
    const db = new Database(":memory:");
    db.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, password_hash TEXT, display_name TEXT, branch TEXT DEFAULT '', college TEXT DEFAULT '', bio TEXT DEFAULT '', github TEXT DEFAULT '', is_public INTEGER DEFAULT 1, created_at TEXT DEFAULT (datetime('now')));
      CREATE TABLE enrollments (user_id INTEGER, slug TEXT, repo_url TEXT DEFAULT '', demo_url TEXT DEFAULT '', started_at TEXT DEFAULT (datetime('now')), PRIMARY KEY (user_id, slug));
      CREATE TABLE progress (user_id INTEGER, slug TEXT, idx INTEGER, note TEXT DEFAULT '', done_at TEXT DEFAULT (datetime('now')), PRIMARY KEY (user_id, slug, idx));
      INSERT INTO users (id, username, password_hash, display_name) VALUES (1, 'old', 'h', 'Old User');
      INSERT INTO enrollments (user_id, slug, repo_url) VALUES (1, 'url-shortener', 'https://github.com/o/r');`);
    migrate(db);
    expect(db.pragma("user_version", { simple: true })).toBe(2);
    const e = db.prepare("SELECT repo_url, repo_stars, repo_verified_at FROM enrollments").get() as Record<string, unknown>;
    expect(e).toMatchObject({ repo_url: "https://github.com/o/r", repo_stars: 0, repo_verified_at: null });
  });
  it("is idempotent", () => {
    const db = openDb(":memory:");
    expect(() => migrate(db)).not.toThrow();
    expect(db.pragma("user_version", { simple: true })).toBe(2);
  });
  it("cascades deletes from users to enrollments and progress", () => {
    const db = openDb(":memory:");
    db.prepare("INSERT INTO users (id, username, password_hash, display_name) VALUES (1,'a','h','A')").run();
    db.prepare("INSERT INTO enrollments (user_id, slug) VALUES (1,'x')").run();
    db.prepare("INSERT INTO progress (user_id, slug, idx) VALUES (1,'x',0)").run();
    db.prepare("DELETE FROM users WHERE id=1").run();
    expect(db.prepare("SELECT COUNT(*) c FROM enrollments").get()).toMatchObject({ c: 0 });
    expect(db.prepare("SELECT COUNT(*) c FROM progress").get()).toMatchObject({ c: 0 });
  });
});
