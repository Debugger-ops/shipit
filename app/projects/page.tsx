import Link from "next/link";
import { BRANCHES, LEVELS, PROJECTS } from "@/lib/catalog";
import { enrollmentCounts } from "@/lib/db";

export const metadata = { title: "Projects" };
export const dynamic = "force-dynamic";

const SORTS = { recommended: "Recommended", hours_asc: "Shortest first", hours_desc: "Longest first", popular: "Most started" } as const;
type Sort = keyof typeof SORTS;
const levelRank = { Beginner: 0, Intermediate: 1, Advanced: 2 } as const;

export default function Projects({ searchParams }: { searchParams: { branch?: string; level?: string; q?: string; sort?: string } }) {
  const { branch, level } = searchParams;
  const q = (searchParams.q ?? "").trim().toLowerCase().slice(0, 60);
  const sort: Sort = (searchParams.sort as Sort) in SORTS ? (searchParams.sort as Sort) : "recommended";
  const counts = enrollmentCounts();

  const list = PROJECTS.filter((p) =>
    (!branch || (p.branches as string[]).includes(branch)) && (!level || p.level === level) &&
    (!q || [p.title, p.pitch, ...p.stack, ...p.milestones.map((m) => m.title)].join(" ").toLowerCase().includes(q)),
  ).sort((a, b) =>
    sort === "hours_asc" ? a.hours - b.hours : sort === "hours_desc" ? b.hours - a.hours
    : sort === "popular" ? (counts[b.slug] ?? 0) - (counts[a.slug] ?? 0)
    : levelRank[a.level] - levelRank[b.level] || a.hours - b.hours);

  const href = (over: Record<string, string>) => {
    const p = new URLSearchParams(Object.entries({ branch, level, q: searchParams.q, sort: searchParams.sort, ...over }).filter(([, v]) => v) as [string, string][]);
    return `/projects${p.size ? `?${p}` : ""}`;
  };

  return (<>
    <h1 style={{ marginTop: 36 }}>Projects</h1>
    <form className="filters" method="get" role="search">
      <input type="search" name="q" placeholder="Search title, stack or milestone…" defaultValue={searchParams.q ?? ""} aria-label="Search projects" />
      <select name="branch" defaultValue={branch ?? ""} aria-label="Branch"><option value="">All branches</option>{BRANCHES.map((b) => <option key={b}>{b}</option>)}</select>
      <select name="level" defaultValue={level ?? ""} aria-label="Level"><option value="">All levels</option>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select>
      <select name="sort" defaultValue={sort} aria-label="Sort">{Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <button className="btn sm">Apply</button>
    </form>
    <div className="chips" aria-label="Quick branch filter">
      <Link className="chip" href={href({ branch: "" })} aria-current={!branch}>All</Link>
      {BRANCHES.map((b) => <Link key={b} className="chip" href={href({ branch: b })} aria-current={branch === b}>{b}</Link>)}
    </div>
    <p className="hint" aria-live="polite">{list.length} project{list.length === 1 ? "" : "s"}{(branch || level || q) && <> · <Link href="/projects">clear filters</Link></>}</p>
    <div className="grid">
      {list.map((p) => (
        <Link key={p.slug} href={`/projects/${p.slug}`} className="card">
          <span className={`tag ${p.level}`}>{p.level}</span><span className="tag">~{p.hours} h</span>
          {(counts[p.slug] ?? 0) > 0 && <span className="tag">{counts[p.slug]} started</span>}
          <h3>{p.title}</h3><p>{p.pitch}</p>
          {p.branches.slice(0, 3).map((b) => <span className="tag" key={b}>{b}</span>)}
        </Link>))}
    </div>
    {!list.length && <p className="mut">No projects match. <Link href="/projects">Clear filters</Link></p>}
  </>);
}
