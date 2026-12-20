"use server";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, getEnrollment } from "@/lib/db";
import { createSession, currentUser, destroySession } from "@/lib/auth";
import { getProject } from "@/lib/catalog";
import { rateLimit, resetRateLimit, retryText } from "@/lib/ratelimit";
import { cleanGithubUser, httpUrl, validatePassword, validateUsername } from "@/lib/validation";
import { verifyRepo } from "@/lib/github";

export type FormState = { error?: string; ok?: string } | undefined;

const COST = 12;
const str = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
let dummyHash: string | undefined;

function clientIp() {
  const h = headers();
  return (h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? "local").trim();
}

async function requireUser() {
  const u = await currentUser();
  if (!u) redirect("/login");
  return u;
}

export async function signup(_: FormState, f: FormData): Promise<FormState> {
  const ip = clientIp();
  const rl = rateLimit(`signup:${ip}`, 5, 60 * 60_000);
  if (!rl.ok) return { error: `Too many sign-ups from this network. Try again in ${retryText(rl.retryAfterSec)}.` };
  const username = str(f, "username", 30).toLowerCase();
  const password = String(f.get("password") ?? "");
  const display = str(f, "display_name", 60) || username;
  const bad = validateUsername(username) ?? validatePassword(password, username);
  if (bad) return { error: bad };
  const hash = await bcrypt.hash(password, COST);
  let id: number;
  try {
    id = Number(db().prepare("INSERT INTO users (username, password_hash, display_name) VALUES (?, ?, ?)").run(username, hash, display).lastInsertRowid);
  } catch (e) {
    if ((e as { code?: string }).code === "SQLITE_CONSTRAINT_UNIQUE") return { error: "That username is taken." };
    throw e;
  }
  await createSession(id);
  redirect("/dashboard");
}

export async function login(_: FormState, f: FormData): Promise<FormState> {
  const ip = clientIp();
  const username = str(f, "username", 30).toLowerCase();
  const password = String(f.get("password") ?? "");
  // Two buckets: per account+IP (stops guessing one account) and per IP (stops spraying many accounts).
  const a = rateLimit(`login:${ip}:${username}`, 8, 15 * 60_000);
  const b = rateLimit(`login-ip:${ip}`, 40, 15 * 60_000);
  if (!a.ok || !b.ok) return { error: `Too many attempts. Try again in ${retryText(Math.max(a.retryAfterSec, b.retryAfterSec))}.` };

  const row = db().prepare("SELECT id, password_hash FROM users WHERE username = ?").get(username) as { id: number; password_hash: string } | undefined;
  dummyHash ??= bcrypt.hashSync("shipit-dummy-password", COST);
  const ok = await bcrypt.compare(password, row?.password_hash ?? dummyHash);
  if (!row || !ok) return { error: "Wrong username or password." };

  resetRateLimit(`login:${ip}:${username}`);
  if (bcrypt.getRounds(row.password_hash) < COST) // transparently upgrade old hashes
    db().prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(await bcrypt.hash(password, COST), row.id);
  await createSession(row.id);
  redirect("/dashboard");
}

export async function logout() { destroySession(); redirect("/"); }

export async function startProject(slug: string) {
  const u = await requireUser();
  if (!getProject(slug)) return;
  db().prepare("INSERT OR IGNORE INTO enrollments (user_id, slug) VALUES (?, ?)").run(u.id, slug);
  revalidatePath("/dashboard"); revalidatePath(`/projects/${slug}`);
}

export async function toggleMilestone(slug: string, idx: number, f: FormData) {
  const u = await requireUser();
  const p = getProject(slug);
  if (!p || !Number.isInteger(idx) || idx < 0 || idx >= p.milestones.length) return;
  if (!getEnrollment(u.id, slug)) return; // must have started the project
  const exists = db().prepare("SELECT 1 FROM progress WHERE user_id=? AND slug=? AND idx=?").get(u.id, slug, idx);
  if (exists) db().prepare("DELETE FROM progress WHERE user_id=? AND slug=? AND idx=?").run(u.id, slug, idx);
  else db().prepare("INSERT INTO progress (user_id, slug, idx, note) VALUES (?,?,?,?)").run(u.id, slug, idx, str(f, "note", 500));
  revalidatePath(`/projects/${slug}`); revalidatePath("/dashboard"); revalidatePath(`/u/${u.username}`);
}

export async function saveNote(slug: string, idx: number, f: FormData) {
  const u = await requireUser();
  db().prepare("UPDATE progress SET note = ? WHERE user_id=? AND slug=? AND idx=?").run(str(f, "note", 500), u.id, slug, idx);
  revalidatePath(`/projects/${slug}`); revalidatePath(`/u/${u.username}`);
}

export async function saveLinks(slug: string, f: FormData) {
  const u = await requireUser();
  const repo = httpUrl(str(f, "repo_url", 300));
  const prev = getEnrollment(u.id, slug);
  // Changing the repo URL invalidates any earlier verification.
  const keep = prev && prev.repo_url === repo;
  db().prepare(`UPDATE enrollments SET repo_url=?, demo_url=?,
      repo_verified_at = CASE WHEN ? THEN repo_verified_at END, repo_pushed_at = CASE WHEN ? THEN repo_pushed_at END
      WHERE user_id=? AND slug=?`)
    .run(repo, httpUrl(str(f, "demo_url", 300)), keep ? 1 : 0, keep ? 1 : 0, u.id, slug);
  revalidatePath(`/projects/${slug}`); revalidatePath(`/u/${u.username}`); revalidatePath("/dashboard");
}

export async function verifyRepoAction(slug: string, _: FormState, __: FormData): Promise<FormState> {
  const u = await requireUser();
  const rl = rateLimit(`verify:${u.id}`, 10, 60 * 60_000);
  if (!rl.ok) return { error: `Verification limit reached. Try again in ${retryText(rl.retryAfterSec)}.` };
  const e = getEnrollment(u.id, slug);
  if (!e || !e.repo_url) return { error: "Save a GitHub repo URL first." };
  const r = await verifyRepo(e.repo_url, u.github, e.started_at);
  if (!r.ok) return { error: r.error };
  db().prepare("UPDATE enrollments SET repo_verified_at=datetime('now'), repo_pushed_at=?, repo_stars=?, repo_lang=? WHERE user_id=? AND slug=?")
    .run(r.pushedAt, r.stars, r.language, u.id, slug);
  revalidatePath(`/projects/${slug}`); revalidatePath(`/u/${u.username}`); revalidatePath("/dashboard");
  return { ok: `Verified ${r.fullName}${r.language ? ` · ${r.language}` : ""} · ★ ${r.stars}` };
}

export async function resetProject(slug: string, f: FormData) {
  const u = await requireUser();
  if (str(f, "confirm", 40).toLowerCase() !== "reset") return;
  db().transaction(() => {
    db().prepare("DELETE FROM progress WHERE user_id=? AND slug=?").run(u.id, slug);
    db().prepare("DELETE FROM enrollments WHERE user_id=? AND slug=?").run(u.id, slug);
  })();
  revalidatePath("/dashboard"); revalidatePath(`/projects/${slug}`); revalidatePath(`/u/${u.username}`);
  redirect("/dashboard");
}

export async function saveProfile(f: FormData) {
  const u = await requireUser();
  db().prepare("UPDATE users SET display_name=?, branch=?, college=?, bio=?, github=?, is_public=? WHERE id=?")
    .run(str(f, "display_name", 60) || u.username, str(f, "branch", 30), str(f, "college", 100), str(f, "bio", 280), cleanGithubUser(str(f, "github", 39)), f.get("is_public") ? 1 : 0, u.id);
  revalidatePath("/dashboard"); revalidatePath(`/u/${u.username}`);
}

export async function changePassword(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const rl = rateLimit(`pw:${u.id}`, 5, 15 * 60_000);
  if (!rl.ok) return { error: `Too many attempts. Try again in ${retryText(rl.retryAfterSec)}.` };
  const cur = String(f.get("current") ?? ""), next = String(f.get("next") ?? "");
  const row = db().prepare("SELECT password_hash FROM users WHERE id=?").get(u.id) as { password_hash: string };
  if (!(await bcrypt.compare(cur, row.password_hash))) return { error: "Current password is wrong." };
  const bad = validatePassword(next, u.username);
  if (bad) return { error: bad };
  db().prepare("UPDATE users SET password_hash=? WHERE id=?").run(await bcrypt.hash(next, COST), u.id);
  return { ok: "Password updated." };
}

export async function deleteAccount(f: FormData) {
  const u = await requireUser();
  if (str(f, "confirm", 40).toLowerCase() !== u.username) return;
  db().prepare("DELETE FROM users WHERE id=?").run(u.id); // enrollments/progress cascade
  destroySession();
  redirect("/");
}
