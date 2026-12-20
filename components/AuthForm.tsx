"use client";
import { useFormState, useFormStatus } from "react-dom";
import Link from "next/link";
import { login, signup } from "@/app/actions";

function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <button className="btn" disabled={pending}>{pending ? "…" : label}</button>;
}

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [state, action] = useFormState(mode === "login" ? login : signup, undefined);
  return (
    <form action={action} className="stack" style={{ marginTop: 40 }}>
      <h1 style={{ fontSize: 30 }}>{mode === "login" ? "Log in" : "Create your portfolio"}</h1>
      {mode === "signup" && <><label htmlFor="display_name">Your name</label><input id="display_name" name="display_name" autoComplete="name" /></>}
      <label htmlFor="username">Username</label><input id="username" name="username" required autoComplete="username" autoCapitalize="none" spellCheck={false} />
      <label htmlFor="password">Password {mode === "signup" && "(8+ characters)"}</label>
      <input id="password" name="password" type="password" required minLength={mode === "signup" ? 8 : 1} autoComplete={mode === "login" ? "current-password" : "new-password"} />
      <div aria-live="polite">{state?.error && <div className="err" role="alert">{state.error}</div>}</div>
      <p><Submit label={mode === "login" ? "Log in" : "Sign up"} /></p>
      <p className="mut">{mode === "login" ? <>New here? <Link href="/signup">Sign up</Link></> : <>Have an account? <Link href="/login">Log in</Link></>}</p>
    </form>
  );
}
