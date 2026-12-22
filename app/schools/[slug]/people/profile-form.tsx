"use client";

import { useActionState, type ReactNode } from "react";
import { saveProfile } from "./actions";

export function ProfileForm({ slug, userId, section, label, children }: {
  slug: string;
  userId: number;
  section: "work" | "personal" | "financial";
  label: string;
  children: ReactNode;
}) {
  const [state, action, pending] = useActionState(saveProfile.bind(null, slug, userId, section), { error: "" });
  return <form action={action} className="profile-form" onReset={event => event.preventDefault()}>
    <div className="profile-fields">{children}</div>
    {state.error && <p className="message" role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? "Saving…" : label}</button>
  </form>;
}
