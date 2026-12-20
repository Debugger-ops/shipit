import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { PROJECTS, getProject } from "@/lib/catalog";
import { getEnrollment, getProjectProgress } from "@/lib/db";
import { buildReadme } from "@/lib/readme";
import { parseGithubRepo } from "@/lib/validation";
import { resetProject, saveLinks, saveNote, startProject, toggleMilestone } from "@/app/actions";
import { ProgressRing } from "@/components/ProgressRing";
import { VerifyRepo } from "@/components/VerifyRepo";

export const dynamic = "force-dynamic";
export const generateStaticParams = () => PROJECTS.map((p) => ({ slug: p.slug }));
export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = getProject(params.slug);
  return p ? { title: p.title, description: p.pitch, openGraph: { title: p.title, description: p.pitch } } : {};
}

const fmt = (d: string) => new Date(d.replace(" ", "T") + "Z").toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" });

export default async function ProjectPage({ params }: { params: { slug: string } }) {
  const p = getProject(params.slug);
  if (!p) notFound();
  const user = await currentUser();
  const enr = user ? getEnrollment(user.id, p.slug) : undefined;
  const rows = user ? getProjectProgress(user.id, p.slug) : [];
  const done = new Map(rows.map((r) => [r.idx, r]));
  const pct = Math.round((done.size / p.milestones.length) * 100);
  const nextIdx = p.milestones.findIndex((_, i) => !done.has(i));
  const gh = enr?.repo_url ? parseGithubRepo(enr.repo_url) : null;
  const related = PROJECTS.filter((x) => x.slug !== p.slug && x.branches.some((b) => p.branches.includes(b))).sort((a, b) => Math.abs(a.hours - p.hours) - Math.abs(b.hours - p.hours)).slice(0, 3);

  return (<>
    <p style={{ marginTop: 28 }}><Link href="/projects">← All projects</Link></p>
    <span className={`tag ${p.level}`}>{p.level}</span><span className="tag">~{p.hours} h</span>
    {p.branches.map((b) => <span className="tag" key={b}>{b}</span>)}
    <h1>{p.title}</h1>
    <p className="mut">{p.pitch}</p>
    <p><b>Stack:</b> {p.stack.join(" · ")}</p>
    {p.prereqs && <div className="callout"><b>Before you start:</b> {p.prereqs.join(" · ")}</div>}

    <div style={{ marginTop: 16 }}>
      {!user && <Link href="/signup" className="btn">Sign up free to track progress</Link>}
      {user && !enr && <form action={startProject.bind(null, p.slug)}><button className="btn">Start this project</button></form>}
    </div>
    {enr && <div className="card row" style={{ marginTop: 16 }}>
      <ProgressRing pct={pct} size={64} stroke={6} />
      <div style={{ flex: 1, minWidth: 180 }}>
        <b>{pct === 100 ? "Project complete 🎉" : `${done.size}/${p.milestones.length} milestones`}</b>
        <div className="mut">Started {fmt(enr.started_at)}{enr.repo_verified_at && " · repo verified ✅"}</div>
      </div>
    </div>}

    <h2>Milestones</h2>
    <div className="card timeline">
      {p.milestones.map((m, i) => {
        const d = done.get(i);
        return (
          <div key={i} className={`ms ${d ? "done" : ""} ${enr && i === nextIdx ? "next" : ""}`}>
            <div className="n" aria-hidden>{d ? "✓" : i + 1}</div>
            <div style={{ flex: 1 }}>
              <h3>{m.title}</h3>
              <div className="mut">{m.detail}</div>
              {d && <div className="hint">Completed {fmt(d.done_at)}</div>}
              {enr && d && (
                <form action={saveNote.bind(null, p.slug, i)}>
                  <input name="note" defaultValue={d.note} placeholder="Add your measured result…" maxLength={500} aria-label={`Note for ${m.title}`} />
                  <button className="btn sm ghost">Save note</button>
                </form>)}
              {enr && (
                <form action={toggleMilestone.bind(null, p.slug, i)}>
                  {!d && <input name="note" placeholder="What did you measure or learn? (optional)" maxLength={500} aria-label={`Result for ${m.title}`} />}
                  <button className="btn sm ghost">{d ? "Undo" : "Mark done"}</button>
                </form>)}
            </div>
          </div>);
      })}
    </div>

    {enr && <>
      <h2>Your links</h2>
      <form action={saveLinks.bind(null, p.slug)} className="stack">
        <label htmlFor="repo_url">GitHub repo URL</label><input id="repo_url" name="repo_url" defaultValue={enr.repo_url} placeholder="https://github.com/you/project" />
        <label htmlFor="demo_url">Live demo URL</label><input id="demo_url" name="demo_url" defaultValue={enr.demo_url} placeholder="https://..." />
        <p><button className="btn sm">Save links</button></p>
      </form>
      {gh && <div className="card" style={{ maxWidth: 440 }}>
        <b>{enr.repo_verified_at ? "✅ Verified on GitHub" : "Not verified yet"}</b>
        <p>{enr.repo_verified_at
          ? <>{gh.owner}/{gh.repo}{enr.repo_lang && ` · ${enr.repo_lang}`} · ★ {enr.repo_stars}{enr.repo_pushed_at && ` · last push ${fmt(enr.repo_pushed_at.replace("T", " ").replace("Z", ""))}`}</>
          : "ShipIt checks the repo is public, owned by the GitHub username on your profile, and has commits since you started."}</p>
        <VerifyRepo slug={p.slug} verified={!!enr.repo_verified_at} />
      </div>}
    </>}

    <h2>Resume bullet template</h2>
    <pre>{p.resumeBullet}</pre>
    <p className="mut">Replace the {"{braces}"} with numbers you actually measured. Recruiters check.</p>

    <h2>README template</h2>
    <details><summary>Show README.md starter</summary><pre>{buildReadme(p, { author: user?.display_name, repo: enr?.repo_url })}</pre></details>

    {related.length > 0 && <>
      <h2>Related projects</h2>
      <div className="grid">{related.map((r) => (
        <Link key={r.slug} href={`/projects/${r.slug}`} className="card"><span className={`tag ${r.level}`}>{r.level}</span><span className="tag">~{r.hours} h</span><h3>{r.title}</h3></Link>))}</div>
    </>}

    {enr && <>
      <h2>Danger zone</h2>
      <form action={resetProject.bind(null, p.slug)} className="danger-zone stack">
        <p className="mut">Removes this project and all its milestone progress from your account. Type <code>reset</code> to confirm.</p>
        <input name="confirm" placeholder="reset" aria-label="Type reset to confirm" autoComplete="off" />
        <p><button className="btn sm danger">Reset project</button></p>
      </form>
    </>}
  </>);
}
