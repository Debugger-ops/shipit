import { redirect } from "next/navigation";
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { getEnrollments, getProgress } from "@/lib/db";
import { BRANCHES, PROJECTS, getProject } from "@/lib/catalog";
import { deleteAccount, saveProfile } from "@/app/actions";
import { computeBadges, computeStreak, hoursShipped, nextUp, projectProgress } from "@/lib/stats";
import { ProgressRing } from "@/components/ProgressRing";
import { Badges } from "@/components/Badges";
import { PasswordForm } from "@/components/PasswordForm";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const enr = getEnrollments(user.id);
  const prog = getProgress(user.id);
  const slugs = enr.map((e) => e.slug);
  const streak = computeStreak(prog.map((p) => p.done_at));
  const badges = computeBadges({
    projects: PROJECTS, done: prog, enrolledSlugs: slugs,
    verifiedSlugs: enr.filter((e) => e.repo_verified_at).map((e) => e.slug), longestStreak: streak.longest,
  });
  const finished = enr.filter((e) => { const p = getProject(e.slug); return p && projectProgress(p, prog).complete; }).length;
  const next = nextUp(PROJECTS, prog, slugs);

  return (<>
    <h1 style={{ marginTop: 36 }}>Hi {user.display_name}</h1>
    <p>Public portfolio: <Link href={`/u/${user.username}`}>/u/{user.username}</Link>{!user.is_public && <span className="mut"> (currently hidden)</span>}</p>

    <div className="grid sm">
      <div className="stat"><b>🔥 {streak.current}</b><span>day streak (best {streak.longest})</span></div>
      <div className="stat"><b>{prog.length}</b><span>milestones shipped</span></div>
      <div className="stat"><b>{finished}</b><span>projects finished</span></div>
      <div className="stat"><b>{hoursShipped(PROJECTS, prog)}h</b><span>of work shipped</span></div>
    </div>

    {next && <div className="card row between" style={{ marginTop: 16 }}>
      <div><span className="mut">Up next · {next.project.title}</span><h3 style={{ margin: 0 }}>Milestone {next.idx + 1}: {next.project.milestones[next.idx].title}</h3></div>
      <Link className="btn sm" href={`/projects/${next.project.slug}`}>Continue</Link>
    </div>}

    <h2>Your projects</h2>
    {!enr.length && <p className="mut">Nothing started yet. <Link href="/projects">Pick your first project →</Link></p>}
    <div className="grid">
      {enr.map((e) => { const p = getProject(e.slug); if (!p) return null;
        const pp = projectProgress(p, prog); const pct = Math.round((pp.done / pp.total) * 100);
        return (<Link key={e.slug} href={`/projects/${e.slug}`} className="card row">
          <ProgressRing pct={pct} />
          <div style={{ flex: 1, minWidth: 0 }}><h3>{p.title}</h3>
            <span className="mut">{pp.done}/{pp.total} milestones{pp.complete ? " · complete 🎉" : ""}</span>
            {e.repo_verified_at && <div><span className="tag verified">✅ repo verified</span></div>}</div>
        </Link>); })}
    </div>

    <h2>Badges</h2>
    <Badges badges={badges} />

    <h2>Profile</h2>
    <form action={saveProfile} className="stack">
      <label htmlFor="display_name">Display name</label><input id="display_name" name="display_name" defaultValue={user.display_name} />
      <label htmlFor="branch">Branch</label><select id="branch" name="branch" defaultValue={user.branch}><option value="">-</option>{BRANCHES.map((b) => <option key={b}>{b}</option>)}</select>
      <label htmlFor="college">College</label><input id="college" name="college" defaultValue={user.college} />
      <label htmlFor="github">GitHub username (used to verify your repos)</label><input id="github" name="github" defaultValue={user.github} />
      <label htmlFor="bio">Short bio (280 chars)</label><textarea id="bio" name="bio" rows={3} maxLength={280} defaultValue={user.bio} />
      <label><input type="checkbox" name="is_public" defaultChecked={!!user.is_public} style={{ width: "auto", marginRight: 8 }} />Make my portfolio public</label>
      <p><button className="btn">Save profile</button></p>
    </form>

    <h2>Security</h2>
    <PasswordForm />
    <form action={deleteAccount} className="danger-zone stack" style={{ marginTop: 24 }}>
      <b>Delete account</b>
      <p className="mut">Permanently deletes your profile, projects and progress. Type your username <code>{user.username}</code> to confirm.</p>
      <input name="confirm" autoComplete="off" aria-label="Type your username to confirm" />
      <p><button className="btn sm danger">Delete my account</button></p>
    </form>
  </>);
}
