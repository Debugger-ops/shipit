import { describe, expect, it } from "vitest";
import { verifyRepo } from "@/lib/github";

const repo = (o: object, status = 200) => (async () => new Response(JSON.stringify(o), { status })) as unknown as typeof fetch;
const good = { private: false, owner: { login: "Octo" }, pushed_at: "2026-03-05T10:00:00Z", stargazers_count: 4, language: "Rust", full_name: "Octo/raft" };

describe("verifyRepo", () => {
  it("verifies a matching public repo", async () => {
    const r = await verifyRepo("https://github.com/octo/raft", "octo", "2026-03-01 09:00:00", repo(good));
    expect(r).toMatchObject({ ok: true, stars: 4, language: "Rust" });
  });
  it("requires a github handle on the profile", async () =>
    expect(await verifyRepo("https://github.com/octo/raft", "", "2026-03-01 09:00:00", repo(good))).toMatchObject({ ok: false, error: expect.stringMatching(/profile/) }));
  it("rejects a repo owned by someone else without calling GitHub", async () => {
    let called = false;
    const f = (async () => { called = true; return new Response("{}"); }) as unknown as typeof fetch;
    const r = await verifyRepo("https://github.com/someone/raft", "octo", "2026-03-01 09:00:00", f);
    expect(r.ok).toBe(false); expect(called).toBe(false);
  });
  it("rejects when the API owner differs (renamed/transferred)", async () =>
    expect((await verifyRepo("https://github.com/octo/raft", "octo", "2026-03-01 09:00:00", repo({ ...good, owner: { login: "other" } }))).ok).toBe(false));
  it("rejects repos with no activity since the project started", async () =>
    expect(await verifyRepo("https://github.com/octo/raft", "octo", "2026-04-01 09:00:00", repo(good))).toMatchObject({ ok: false, error: expect.stringMatching(/commits/) }));
  it("handles 404, rate limits and network failure", async () => {
    expect(await verifyRepo("https://github.com/octo/raft", "octo", "2026-03-01 00:00:00", repo({}, 404))).toMatchObject({ ok: false, error: expect.stringMatching(/not found/i) });
    expect(await verifyRepo("https://github.com/octo/raft", "octo", "2026-03-01 00:00:00", repo({}, 403))).toMatchObject({ ok: false, error: expect.stringMatching(/rate limit/i) });
    const boom = (async () => { throw new Error("net"); }) as unknown as typeof fetch;
    expect(await verifyRepo("https://github.com/octo/raft", "octo", "2026-03-01 00:00:00", boom)).toMatchObject({ ok: false });
  });
});
