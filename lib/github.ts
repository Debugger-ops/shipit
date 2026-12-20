import { parseGithubRepo } from "./validation";

export type RepoCheck =
  | { ok: true; pushedAt: string; stars: number; language: string; fullName: string }
  | { ok: false; error: string };

/**
 * Verifies that a repo exists, is public, belongs to the claimed GitHub handle,
 * and has been pushed to since the student started the project.
 */
export async function verifyRepo(repoUrl: string, claimedHandle: string, startedAt: string, fetchImpl: typeof fetch = fetch): Promise<RepoCheck> {
  const parsed = parseGithubRepo(repoUrl);
  if (!parsed) return { ok: false, error: "Enter a repo URL like https://github.com/you/project." };
  if (!claimedHandle) return { ok: false, error: "Add your GitHub username to your profile first." };
  if (parsed.owner.toLowerCase() !== claimedHandle.toLowerCase())
    return { ok: false, error: `Repo owner is ${parsed.owner}, but your profile says ${claimedHandle}.` };
  try {
    const res = await fetchImpl(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}`, {
      headers: {
        Accept: "application/vnd.github+json", "User-Agent": "shipit-verifier",
        ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
      },
      signal: AbortSignal.timeout(6000), cache: "no-store",
    });
    if (res.status === 404) return { ok: false, error: "Repo not found, or it is private. Make it public to verify." };
    if (res.status === 403 || res.status === 429) return { ok: false, error: "GitHub rate limit hit. Try again in a few minutes." };
    if (!res.ok) return { ok: false, error: `GitHub returned ${res.status}.` };
    const j = (await res.json()) as { pushed_at?: string; stargazers_count?: number; language?: string | null; full_name?: string; private?: boolean; owner?: { login?: string } };
    if (j.private) return { ok: false, error: "Repo is private." };
    if ((j.owner?.login ?? "").toLowerCase() !== claimedHandle.toLowerCase()) return { ok: false, error: "Repo owner does not match your GitHub username." };
    const pushed = j.pushed_at ?? "";
    const started = Date.parse(startedAt.replace(" ", "T") + "Z");
    if (!pushed || (Number.isFinite(started) && Date.parse(pushed) < started - 86_400_000))
      return { ok: false, error: "No commits since you started this project. Push your work first." };
    return { ok: true, pushedAt: pushed, stars: j.stargazers_count ?? 0, language: j.language ?? "", fullName: j.full_name ?? `${parsed.owner}/${parsed.repo}` };
  } catch {
    return { ok: false, error: "Could not reach GitHub. Try again." };
  }
}
