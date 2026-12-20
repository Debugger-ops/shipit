import type { Project } from "./catalog";

export type DoneRow = { slug: string; idx: number; done_at: string };

/** SQLite datetime('now') is "YYYY-MM-DD HH:MM:SS" in UTC. */
export const dayKey = (d: string | Date) =>
  (typeof d === "string" ? d.slice(0, 10) : d.toISOString().slice(0, 10));

const DAY = 86_400_000;
const dayNum = (key: string) => Math.floor(Date.parse(key + "T00:00:00Z") / DAY);

/** current: consecutive days ending today or yesterday. longest: best run ever. */
export function computeStreak(doneAt: string[], today: Date = new Date()) {
  const days = [...new Set(doneAt.map((d) => dayKey(d)))].map(dayNum).sort((a, b) => a - b);
  if (!days.length) return { current: 0, longest: 0 };
  let longest = 1, run = 1;
  for (let i = 1; i < days.length; i++) { run = days[i] === days[i - 1] + 1 ? run + 1 : 1; longest = Math.max(longest, run); }
  const t = dayNum(dayKey(today));
  const last = days[days.length - 1];
  let current = 0;
  if (last === t || last === t - 1) {
    current = 1;
    for (let i = days.length - 1; i > 0 && days[i] === days[i - 1] + 1; i--) current++;
  }
  return { current, longest };
}

export type Badge = { id: string; name: string; desc: string; icon: string; earned: boolean };

export type BadgeInput = {
  projects: Project[];                 // catalog
  done: DoneRow[];                     // all milestone completions
  enrolledSlugs: string[];
  verifiedSlugs: string[];
  longestStreak: number;
};

export function projectProgress(p: Project, done: DoneRow[]) {
  const n = new Set(done.filter((d) => d.slug === p.slug).map((d) => d.idx)).size;
  return { done: Math.min(n, p.milestones.length), total: p.milestones.length, complete: n >= p.milestones.length };
}

export function computeBadges(i: BadgeInput): Badge[] {
  const finished = i.projects.filter((p) => i.enrolledSlugs.includes(p.slug) && projectProgress(p, i.done).complete);
  const branches = new Set(finished.flatMap((p) => p.branches));
  const b = (id: string, name: string, icon: string, desc: string, earned: boolean): Badge => ({ id, name, icon, desc, earned });
  return [
    b("first-step", "First step", "🚀", "Completed your first milestone", i.done.length >= 1),
    b("shipper", "Shipper", "📦", "Finished a whole project", finished.length >= 1),
    b("hat-trick", "Hat trick", "🎩", "Finished 3 projects", finished.length >= 3),
    b("advanced", "Hard mode", "🔥", "Finished an Advanced project", finished.some((p) => p.level === "Advanced")),
    b("streak-3", "3-day streak", "⚡", "Shipped a milestone 3 days in a row", i.longestStreak >= 3),
    b("streak-7", "7-day streak", "🌋", "Shipped a milestone 7 days in a row", i.longestStreak >= 7),
    b("range", "Wide range", "🧭", "Finished projects across 2+ branches", branches.size >= 2),
    b("verified", "Verified", "✅", "A project repo verified against GitHub", i.verifiedSlugs.length >= 1),
  ];
}

/** Hours of work represented by completed milestones (pro-rated per project). */
export function hoursShipped(projects: Project[], done: DoneRow[]) {
  return Math.round(projects.reduce((s, p) => {
    const pp = projectProgress(p, done);
    return s + (pp.total ? p.hours * (pp.done / pp.total) : 0);
  }, 0));
}

/** The first incomplete milestone of the most recently touched, unfinished project. */
export function nextUp(projects: Project[], done: DoneRow[], enrolledSlugs: string[]) {
  const recent = [...done].sort((a, b) => b.done_at.localeCompare(a.done_at));
  const order = [...new Set([...recent.map((r) => r.slug), ...enrolledSlugs])];
  for (const slug of order) {
    const p = projects.find((x) => x.slug === slug);
    if (!p || !enrolledSlugs.includes(slug)) continue;
    const have = new Set(done.filter((d) => d.slug === slug).map((d) => d.idx));
    const idx = p.milestones.findIndex((_, i) => !have.has(i));
    if (idx >= 0) return { project: p, idx };
  }
  return null;
}
