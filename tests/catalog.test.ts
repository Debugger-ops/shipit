import { describe, expect, it } from "vitest";
import { BRANCHES, LEVELS, PROJECTS } from "@/lib/catalog";
import { buildReadme } from "@/lib/readme";

describe("catalog integrity", () => {
  it("has unique, url-safe slugs", () => {
    const slugs = PROJECTS.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/);
  });
  it.each(PROJECTS.map((p) => [p.slug, p] as const))("%s is well-formed", (_, p) => {
    expect(p.milestones).toHaveLength(5);
    expect(LEVELS).toContain(p.level);
    expect(p.branches.length).toBeGreaterThan(0);
    for (const b of p.branches) expect(BRANCHES).toContain(b);
    expect(p.hours).toBeGreaterThan(0);
    expect(p.stack.length).toBeGreaterThan(0);
    for (const m of p.milestones) { expect(m.title.length).toBeGreaterThan(3); expect(m.detail.length).toBeGreaterThan(20); }
    expect(p.resumeBullet).toMatch(/\{[^}]+\}/); // placeholders for numbers the student must measure
  });
  it("every branch has at least one project and one Advanced option exists", () => {
    for (const b of BRANCHES) expect(PROJECTS.some((p) => p.branches.includes(b))).toBe(true);
    expect(PROJECTS.filter((p) => p.level === "Advanced").length).toBeGreaterThanOrEqual(5);
  });
  it("README template lists every milestone", () => {
    const p = PROJECTS[0], r = buildReadme(p, { author: "Sam", repo: "https://github.com/sam/x" });
    for (const m of p.milestones) expect(r).toContain(m.title);
    expect(r).toContain("Built by Sam.");
  });
});
