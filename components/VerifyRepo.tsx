"use client";
import { useFormState, useFormStatus } from "react-dom";
import { verifyRepoAction, type FormState } from "@/app/actions";

function Btn({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <button className="btn sm ghost" disabled={pending}>{pending ? "Checking GitHub…" : label}</button>;
}

export function VerifyRepo({ slug, verified }: { slug: string; verified: boolean }) {
  const [state, action] = useFormState<FormState, FormData>(verifyRepoAction.bind(null, slug), undefined);
  return (
    <form action={action} style={{ marginTop: 8 }}>
      <Btn label={verified ? "Re-verify repo" : "Verify repo on GitHub"} />
      <div aria-live="polite">
        {state?.error && <div className="err">{state.error}</div>}
        {state?.ok && <div className="okmsg">{state.ok}</div>}
      </div>
    </form>
  );
}
