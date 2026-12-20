import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getEnrollments, getProgress, getUserByName } from "@/lib/db";
import { PROJECTS, getProject } from "@/lib/catalog";
import { currentUser } from "@/lib/auth";
import { computeBadges, computeStreak, hoursShipped, projectProgress } from "@/lib/stats";
import { ProgressRing } from "@/components/ProgressRing";
import { Badges } from "@/components/Badges";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { username: string } }): Promise<Metadata> {
  const u = getUserByName(params.username);
  if (!u || !u.is_public) return { title: "Portfolio", robots: { index: false } };
  const n = getProgress(u.id).length;
  const description = `${u.display_name}${u.branch ? `, ${u.branch}` : ""}: ${n} project milestone${n === 1 ? "" : "s"} shipped on ShipIt.`;
  return { title: `${u.display_name} | ShipIt portfolio`, description, openGraph: { title: `${u.display_name} on ShipIt`, description, type: "profile" }, twitter: { card: "summary_large_image" } };
}

export default async function Portfolio({ params }: { params: { username: string } }) {
  const u = getUserByName(params.username);
  const me = await currentUser();
  if (!u || (!u.is_public && me?.id !== u.id)) notFound();
  const prog = getProgress(u.id);
  const enr = getEnrollments(u.id);
  const streak = computeStreak(prog.map((p) => p.done_at));
  const badges = computeBadges({ projects: PROJECTS, done: prog, enrolledSlugs: enr.map((e) => e.slug), verifiedSlugs: enr.filter((e) => e.repo_verified_at).map((e) => e.slug), longestStreak: streak.longest });
  const items = enr.map((e) => {
    const p = getProject(e.slug); if (!p) return null;
    const done = prog.filter((x) => x.slug === e.slug).sort((a, b) => a.idx - b.idx);
    return { e, p, done };
  }).filter((x): x is NonNullable<typeof x> => !!x && x.done.length > 0);

  return (<>
    <h1 style={{ marginTop: 36 }}>{u.display_name}</h1>
    <p className="mut">{[u.branch, u.college].filter(Boolean).join(" · ")}</p>
    {u.bio && <p>{u.bio}</p>}
    {u.github && <p><a href={`https://github.com/${u.github}`} rel="noopener noreferrer">github.com/{u.github}</a></p>}
    {!u.is_public && <p className="callout">Only you can see this page. Turn on “public” in your dashboard to share it.</p>}

    <div className="grid sm">
      <div className="stat"><b>{items.filter((i) => projectProgress(i.p, prog).complete).length}</b><span>projects finished</span></div>
      <div className="stat"><b>{prog.length}</b><span>milestones shipped</span></div>
      <div className="stat"><b>{hoursShipped(PROJECTS, prog)}h</b><span>of work</span></div>
      <div className="stat"><b>{streak.longest}</b><span>best day streak</span></div>
    </div>

    {badges.some((b) => b.earned) && <><h2>Badges</h2><Badges badges={badges} showLocked={false} /></>}

    <h2>Projects</h2>
    {!items.length && <p className="mut">No milestones completed yet.</p>}
    <div className="grid">
      {items.map(({ e, p, done }) => {
        const pct = Math.round((done.length / p.milestones.length) * 100);
        return (
          <div className="card" key={e.slug}>
            <div className="row"><ProgressRing pct={pct} /><div><span className={`tag ${p.level}`}>{p.level}</span>
              {e.repo_verified_at && <span className="tag verified" title={`Verified ${e.repo_verified_at} UTC`}>✅ repo verified</span>}</div></div>
            <h3 style={{ marginTop: 10 }}>{p.title}</h3>
            <p>{done.length}/{p.milestones.length} milestones{pct === 100 ? " · complete" : ""}{e.repo_lang && ` · ${e.repo_lang}`}{e.repo_stars > 0 && ` · ★ ${e.repo_stars}`}</p>
            {done.filter((d) => d.note).slice(0, 3).map((d) => <div className="note" key={d.idx}><b>{p.milestones[d.idx].title}:</b> {d.note}</div>)}
            <div className="row" style={{ marginTop: 8 }}>
              {e.repo_url && <a href={e.repo_url} rel="noopener noreferrer">Code</a>}
              {e.demo_url && <a href={e.demo_url} rel="noopener noreferrer">Live demo</a>}
            </div>
          </div>);
      })}
    </div>
  </>);
}
