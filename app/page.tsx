import Link from "next/link";
import { PROJECTS, BRANCHES } from "@/lib/catalog";

export default function Home() {
  const advanced = PROJECTS.filter((p) => p.level === "Advanced").slice(0, 3);
  const hours = PROJECTS.reduce((s, p) => s + p.hours, 0);
  return (<>
    <section className="hero">
      <h1>Stop collecting certificates.<br /><em>Ship projects recruiters can verify.</em></h1>
      <p>Pick a branch-specific project, work through measurable milestones, link your repo and let GitHub confirm it. You end up with a README, resume bullets and a public portfolio of real work.</p>
      <div className="row" style={{ marginTop: 24 }}>
        <Link href="/projects" className="btn">Browse {PROJECTS.length} projects</Link>
        <Link href="/signup" className="btn ghost">Create free portfolio</Link>
      </div>
    </section>

    <div className="grid sm" style={{ marginBottom: 28 }}>
      <div className="stat"><b>{PROJECTS.length}</b><span>guided projects</span></div>
      <div className="stat"><b>{BRANCHES.length}</b><span>engineering branches</span></div>
      <div className="stat"><b>{PROJECTS.length * 5}</b><span>measurable milestones</span></div>
      <div className="stat"><b>{hours}h</b><span>of real build time</span></div>
    </div>

    <div className="grid">
      {[["Built for every branch", "CSE, ECE, EEE, Mechanical and Civil paths, not just web apps."],
        ["Milestones, not tutorials", "Each project is 5 checkpoints that end in a number, plot or table you can put on your resume."],
        ["Verified, not claimed", "Link your repo and ShipIt checks it on GitHub: public, yours, and active since you started."],
        ["Portfolio that writes itself", "README templates, resume bullets, streaks, badges and a shareable page at /u/yourname."]].map(([t, d]) => (
        <div className="card" key={t}><h3>{t}</h3><p>{d}</p></div>))}
    </div>

    <h2>Ready for a challenge?</h2>
    <div className="grid">
      {advanced.map((p) => (
        <Link key={p.slug} href={`/projects/${p.slug}`} className="card">
          <span className={`tag ${p.level}`}>{p.level}</span><span className="tag">~{p.hours} h</span>
          <h3>{p.title}</h3><p>{p.pitch}</p>
        </Link>))}
    </div>
  </>);
}
