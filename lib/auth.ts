import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getUserById, User } from "./db";

const COOKIE = "shipit_session";
const secret = () => {
  const s = process.env.AUTH_SECRET;
  if (!s && process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET must be set in production");
  return new TextEncoder().encode(s || "dev-only-secret-not-for-production");
};

export async function createSession(userId: number) {
  const token = await new SignJWT({ uid: userId }).setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("30d").sign(secret());
  cookies().set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: (process.env.SITE_URL ?? "").startsWith("https://"), path: "/", maxAge: 60 * 60 * 24 * 30 });
}

export function destroySession() { cookies().delete(COOKIE); }

export async function currentUser(): Promise<User | null> {
  const t = cookies().get(COOKIE)?.value;
  if (!t) return null;
  try {
    const { payload } = await jwtVerify(t, secret());
    return getUserById(Number(payload.uid)) ?? null;
  } catch { return null; }
}
