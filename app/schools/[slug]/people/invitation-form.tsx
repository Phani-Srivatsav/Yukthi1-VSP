"use client";

import { useActionState } from "react";
import { createInvitation } from "./actions";

export function InvitationForm({ slug, userId }: { slug: string; userId: number }) {
  const [state, action, pending] = useActionState(createInvitation.bind(null, slug, userId), { error: "", url: "" });
  return <form className="stack" action={action}>
    <p>Share the link privately with this employee. It expires after seven days. Generating a new link replaces the previous one.</p>
    {state.url && <label>Invitation link<input readOnly value={state.url} onFocus={event => event.currentTarget.select()} /></label>}
    {state.error && <p className="message" role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? "Creating link…" : state.url ? "Generate a new link" : "Create invitation link"}</button>
  </form>;
}
