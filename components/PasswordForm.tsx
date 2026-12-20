"use client";
import { useFormState, useFormStatus } from "react-dom";
import { changePassword, type FormState } from "@/app/actions";

function Btn() { const { pending } = useFormStatus(); return <button className="btn sm" disabled={pending}>{pending ? "…" : "Change password"}</button>; }

export function PasswordForm() {
  const [state, action] = useFormState<FormState, FormData>(changePassword, undefined);
  return (
    <form action={action} className="stack">
      <label htmlFor="current">Current password</label><input id="current" name="current" type="password" required autoComplete="current-password" />
      <label htmlFor="next">New password (8+ characters)</label><input id="next" name="next" type="password" required minLength={8} autoComplete="new-password" />
      <div aria-live="polite">{state?.error && <div className="err">{state.error}</div>}{state?.ok && <div className="okmsg">{state.ok}</div>}</div>
      <p><Btn /></p>
    </form>
  );
}
