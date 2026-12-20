import { describe, expect, it } from "vitest";
import { PROJECTS } from "@/lib/catalog";
import { computeBadges, computeStreak, hoursShipped, nextUp, type DoneRow } from "@/lib/stats";

const today = new Date("2026-03-10T12:00:00Z");
const at = (d: string) => `${d} 10:00:00`;

describe("computeStreak", () => {
  it("is zero with no activity", () => expect(computeStreak([], today)).toEqual({ current: 0, longest: 0 }));
  it("counts consecutive days ending today", () =>
    expect(computeStreak([at("2026-03-08"), at("2026-03-09"), at("2026-03-10")], today)).toEqual({ current: 3, longest: 3 }));
  it("keeps the streak alive if the last day was yesterday", () =>
    expect(computeStreak([at("2026-03-08"), at("2026-03-09")], today).current).toBe(2));
  it("breaks after a missed day but remembers the longest run", () =>
    expect(computeStreak([at("2026-03-01"), at("2026-03-02"), at("2026-03-03"), at("2026-03-08")], today)).toEqual({ current: 0, longest: 3 }));
  it("dedupes several milestones on one day", () =>
    expect(computeStreak([at("2026-03-10"), "2026-03-10 18:00:00", at("2026-03-09")], today)).toEqual({ current: 2, longest: 2 }));
  it("handles month boundaries", () =>
    expect(computeStreak([at("2026-02-28"), at("2026-03-01")], new Date("2026-03-01T01:00:00Z"))).toEqual({ current: 2, longest: 2 }));
});

const full = (slug: string): DoneRow[] => PROJECTS.find((p) => p.slug === slug)!.milestones.map((_, idx) => ({ slug, idx, done_at: at("2026-03-01") }));

describe("computeBadges", () => {
  const base = { projects: PROJECTS, done: [] as DoneRow[], enrolledSlugs: [] as string[], verifiedSlugs: [] as string[], longestStreak: 0 };
  const earned = (i: typeof base) => computeBadges(i).filter((b) => b.earned).map((b) => b.id);
  it("earns nothing at the start", () => expect(earned(base)).toEqual([]));
  it("first step after one milestone", () => expect(earned({ ...base, done: [{ slug: "url-shortener", idx: 0, done_at: at("2026-03-01") }], enrolledSlugs: ["url-shortener"] })).toEqual(["first-step"]));
  it("shipper + hard mode for a finished Advanced project", () => {
    const e = earned({ ...base, done: full("raft-kv-store"), enrolledSlugs: ["raft-kv-store"] });
    expect(e).toEqual(expect.arrayContaining(["first-step", "shipper", "advanced"]));
  });
  it("does not count progress on a project you are not enrolled in", () =>
    expect(earned({ ...base, done: full("url-shortener") })).not.toContain("shipper"));
  it("wide range needs two branches", () => {
    const e = earned({ ...base, done: [...full("cad-gearbox"), ...full("url-shortener")], enrolledSlugs: ["cad-gearbox", "url-shortener"] });
    expect(e).toContain("range");
  });
  it("streak and verified badges", () => expect(earned({ ...base, longestStreak: 7, verifiedSlugs: ["x"] })).toEqual(expect.arrayContaining(["streak-3", "streak-7", "verified"])));
});

describe("hoursShipped / nextUp", () => {
  it("pro-rates hours by completed milestones", () => {
    const p = PROJECTS.find((x) => x.slug === "url-shortener")!; // 15h, 5 milestones
    expect(hoursShipped(PROJECTS, full("url-shortener").slice(0, 2))).toBe(Math.round(p.hours * 2 / 5));
  });
  it("nextUp points at the first incomplete milestone of the most recent project", () => {
    const done = full("url-shortener").slice(0, 2);
    const n = nextUp(PROJECTS, done, ["url-shortener"]);
    expect(n?.project.slug).toBe("url-shortener"); expect(n?.idx).toBe(2);
  });
  it("nextUp is null when everything is complete", () => expect(nextUp(PROJECTS, full("url-shortener"), ["url-shortener"])).toBeNull());
});
