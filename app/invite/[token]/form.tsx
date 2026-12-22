"use client";

import Link from "next/link";
import { useActionState } from "react";
import { acceptInvitation } from "./actions";

export function ActivationForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(acceptInvitation.bind(null, token), { error: "", activated: false });
  if (state.activated) return <div role="status">
    <h2>Your account is ready</h2>
    <p>Sign in using your work email and the password you just created.</p>
    <Link className="action-link" href="/sign-in">Go to sign in</Link>
  </div>;
  return <form className="stack" action={action}>
    <label>New password<input type="password" autoComplete="new-password" name="password" minLength={12} maxLength={128} required /></label>
    <label>Confirm password<input type="password" autoComplete="new-password" name="confirmation" minLength={12} maxLength={128} required /></label>
    {state.error && <p className="message" role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? "Activating…" : "Activate account"}</button>
  </form>;
}
