/** Pure input validation helpers (no I/O) so they are easy to unit-test. */

const COMMON_PASSWORDS = new Set([
  "password", "password1", "12345678", "123456789", "1234567890", "qwerty123", "iloveyou", "11111111",
  "abcd1234", "admin123", "letmein1", "welcome1", "passw0rd", "qwertyuiop", "00000000",
]);

export const USERNAME_RE = /^[a-z0-9_-]{3,30}$/;
const RESERVED = new Set(["admin", "api", "login", "signup", "dashboard", "projects", "u", "settings", "static", "_next", "robots", "sitemap"]);

export function validateUsername(raw: string): string | null {
  const u = raw.trim().toLowerCase();
  if (!USERNAME_RE.test(u)) return "Username: 3-30 chars, letters, numbers, - or _.";
  if (RESERVED.has(u)) return "That username is reserved.";
  return null;
}

export function validatePassword(pw: string, username = ""): string | null {
  if (pw.length < 8) return "Password must be at least 8 characters.";
  // bcrypt silently truncates input at 72 bytes; reject instead of weakening silently.
  if (new TextEncoder().encode(pw).length > 72) return "Password must be 72 bytes or fewer.";
  if (COMMON_PASSWORDS.has(pw.toLowerCase())) return "That password is too common. Pick something less guessable.";
  if (username && pw.toLowerCase() === username.toLowerCase()) return "Password must not match your username.";
  if (/^(.)\1+$/.test(pw)) return "Password must not be one repeated character.";
  return null;
}

export function httpUrl(v: string): string {
  if (!v) return "";
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : "";
  } catch { return ""; }
}

/** Parses https://github.com/<owner>/<repo>[.git][/...] into its parts, or null. */
export function parseGithubRepo(url: string): { owner: string; repo: string } | null {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || !["github.com", "www.github.com"].includes(u.hostname)) return null;
    const [owner, repoRaw] = u.pathname.split("/").filter(Boolean);
    const repo = (repoRaw ?? "").replace(/\.git$/, "");
    if (!owner || !repo) return null;
    if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(owner)) return null;
    if (!/^[A-Za-z0-9._-]{1,100}$/.test(repo) || repo === "." || repo === "..") return null;
    return { owner, repo };
  } catch { return null; }
}

export const cleanGithubUser = (v: string) => v.replace(/[^A-Za-z0-9-]/g, "").slice(0, 39);
