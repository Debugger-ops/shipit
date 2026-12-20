import { beforeEach, describe, expect, it, vi } from "vitest";

let sessionUid: number | null = null;
vi.mock("next/headers", () => ({ headers: () => new Headers({ "x-forwarded-for": "9.9.9.9" }), cookies: () => ({ get: () => undefined, set() {}, delete() {} }) }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => { throw new Error(`REDIRECT:${url}`); } }));
vi.mock("@/lib/auth", async () => {
  const { getUserById } = await import("@/lib/db");
  return {
    createSession: async (id: number) => { sessionUid = id; },
    destroySession: () => { sessionUid = null; },
    currentUser: async () => (sessionUid ? getUserById(sessionUid) ?? null : null),
  };
});

process.env.DATABASE_PATH = ":memory:";
const form = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
const redirected = async (p: Promise<unknown>) => p.then(() => null, (e: Error) => e.message);

async function load() {
  const [actions, dbm, rl] = await Promise.all([import("@/app/actions"), import("@/lib/db"), import("@/lib/ratelimit")]);
  return { ...actions, ...dbm, ...rl };
}

beforeEach(async () => {
  sessionUid = null;
  const { db, _clearRateLimits } = await load();
  _clearRateLimits();
  db().exec("DELETE FROM progress; DELETE FROM enrollments; DELETE FROM users;");
});

describe("signup / login", () => {
  it("creates an account, hashes the password and redirects", async () => {
    const { signup, db } = await load();
    expect(await redirected(signup(undefined, form({ username: "Sam", password: "correct horse 9", display_name: "Sam" })))).toBe("REDIRECT:/dashboard");
    const row = db().prepare("SELECT username, password_hash FROM users").get() as { username: string; password_hash: string };
    expect(row.username).toBe("sam");
    expect(row.password_hash).toMatch(/^\$2[aby]\$12\$/);
  });
  it("rejects weak input and duplicate usernames", async () => {
    const { signup } = await load();
    expect(await signup(undefined, form({ username: "sam", password: "short" }))).toMatchObject({ error: expect.stringMatching(/8 characters/) });
    expect(await signup(undefined, form({ username: "admin", password: "correct horse 9" }))).toMatchObject({ error: expect.stringMatching(/reserved/) });
    await redirected(signup(undefined, form({ username: "sam", password: "correct horse 9" })));
    expect(await signup(undefined, form({ username: "SAM", password: "correct horse 9" }))).toMatchObject({ error: "That username is taken." });
  });
  it("logs in with the right password and rejects the wrong one", async () => {
    const { signup, login } = await load();
    await redirected(signup(undefined, form({ username: "sam", password: "correct horse 9" })));
    expect(await login(undefined, form({ username: "sam", password: "nope nope nope" }))).toMatchObject({ error: "Wrong username or password." });
    expect(await redirected(login(undefined, form({ username: "Sam", password: "correct horse 9" })))).toBe("REDIRECT:/dashboard");
  });
  it("locks an account+IP after 8 bad attempts, even if the 9th is correct", async () => {
    const { signup, login } = await load();
    await redirected(signup(undefined, form({ username: "sam", password: "correct horse 9" })));
    for (let i = 0; i < 8; i++) await login(undefined, form({ username: "sam", password: "wrong wrong" + i }));
    expect(await login(undefined, form({ username: "sam", password: "correct horse 9" }))).toMatchObject({ error: expect.stringMatching(/Too many attempts/) });
  });
  it("rate-limits sign-ups per IP", async () => {
    const { signup } = await load();
    for (let i = 0; i < 5; i++) await redirected(signup(undefined, form({ username: `user${i}`, password: "correct horse 9" })));
    expect(await signup(undefined, form({ username: "user99", password: "correct horse 9" }))).toMatchObject({ error: expect.stringMatching(/Too many sign-ups/) });
  });
  it("upgrades legacy low-cost hashes on login", async () => {
    const { login, db } = await load();
    const bcrypt = (await import("bcryptjs")).default;
    db().prepare("INSERT INTO users (username, password_hash, display_name) VALUES ('old', ?, 'Old')").run(bcrypt.hashSync("legacy password", 10));
    await redirected(login(undefined, form({ username: "old", password: "legacy password" })));
    const { password_hash } = db().prepare("SELECT password_hash FROM users WHERE username='old'").get() as { password_hash: string };
    expect(bcrypt.getRounds(password_hash)).toBe(12);
  });
});

describe("progress", () => {
  async function signedIn() {
    const m = await load();
    await redirected(m.signup(undefined, form({ username: "sam", password: "correct horse 9" })));
    return m;
  }
  it("only lets you tick milestones on projects you started, and validates the index", async () => {
    const m = await signedIn();
    await m.toggleMilestone("url-shortener", 0, form({}));
    expect(m.getProgress(sessionUid!)).toHaveLength(0);
    await m.startProject("url-shortener");
    await m.toggleMilestone("url-shortener", 99, form({}));
    await m.toggleMilestone("url-shortener", -1, form({}));
    expect(m.getProgress(sessionUid!)).toHaveLength(0);
    await m.toggleMilestone("url-shortener", 0, form({ note: "1.2k rps" }));
    expect(m.getProgress(sessionUid!)).toMatchObject([{ idx: 0, note: "1.2k rps" }]);
    await m.toggleMilestone("url-shortener", 0, form({})); // undo
    expect(m.getProgress(sessionUid!)).toHaveLength(0);
  });
  it("edits notes, and clears verification when the repo URL changes", async () => {
    const m = await signedIn();
    await m.startProject("url-shortener"); await m.toggleMilestone("url-shortener", 0, form({}));
    await m.saveNote("url-shortener", 0, form({ note: "p99 8ms" }));
    expect(m.getProgress(sessionUid!)[0].note).toBe("p99 8ms");
    await m.saveLinks("url-shortener", form({ repo_url: "https://github.com/sam/a", demo_url: "javascript:alert(1)" }));
    m.db().prepare("UPDATE enrollments SET repo_verified_at = datetime('now')").run();
    await m.saveLinks("url-shortener", form({ repo_url: "https://github.com/sam/a" }));      // same URL: keep
    expect(m.getEnrollment(sessionUid!, "url-shortener")?.repo_verified_at).not.toBeNull();
    await m.saveLinks("url-shortener", form({ repo_url: "https://github.com/sam/b" }));      // changed: clear
    const e = m.getEnrollment(sessionUid!, "url-shortener")!;
    expect(e.repo_verified_at).toBeNull(); expect(e.demo_url).toBe("");
  });
  it("resetProject needs the confirmation word", async () => {
    const m = await signedIn();
    await m.startProject("url-shortener"); await m.toggleMilestone("url-shortener", 0, form({}));
    await m.resetProject("url-shortener", form({ confirm: "yes" }));
    expect(m.getEnrollments(sessionUid!)).toHaveLength(1);
    expect(await redirected(m.resetProject("url-shortener", form({ confirm: "Reset" })))).toBe("REDIRECT:/dashboard");
    expect(m.getEnrollments(sessionUid!)).toHaveLength(0); expect(m.getProgress(sessionUid!)).toHaveLength(0);
  });
  it("changePassword checks the current password and the new one's strength", async () => {
    const m = await signedIn();
    expect(await m.changePassword(undefined, form({ current: "wrong", next: "another good one" }))).toMatchObject({ error: expect.stringMatching(/Current password/) });
    expect(await m.changePassword(undefined, form({ current: "correct horse 9", next: "short" }))).toMatchObject({ error: expect.stringMatching(/8 characters/) });
    expect(await m.changePassword(undefined, form({ current: "correct horse 9", next: "another good one" }))).toMatchObject({ ok: expect.any(String) });
    expect(await redirected(m.login(undefined, form({ username: "sam", password: "another good one" })))).toBe("REDIRECT:/dashboard");
  });
  it("deleteAccount cascades and requires the username", async () => {
    const m = await signedIn();
    await m.startProject("url-shortener");
    await m.deleteAccount(form({ confirm: "nope" }));
    expect(m.getUserByName("sam")).toBeDefined();
    expect(await redirected(m.deleteAccount(form({ confirm: "sam" })))).toBe("REDIRECT:/");
    expect(m.getUserByName("sam")).toBeUndefined();
    expect((m.db().prepare("SELECT COUNT(*) c FROM enrollments").get() as { c: number }).c).toBe(0);
  });
});
