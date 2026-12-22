"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef } from "react";
import { createSchool, type RegistrationState } from "./actions";

export function SchoolRegistrationForm() {
  const [state, action, pending] = useActionState(createSchool, { status: "idle" } as RegistrationState);
  const form = useRef<HTMLFormElement>(null);
  const confirmation = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (state.status === "registered") confirmation.current?.focus();
    if (state.status === "error") {
      const field = state.field && form.current?.elements.namedItem(state.field);
      if (field instanceof HTMLInputElement) field.focus();
    }
  }, [state]);

  if (state.status === "registered") return (
    <section className="panel" aria-labelledby="school-created">
      <h2 id="school-created" ref={confirmation} tabIndex={-1}>{state.schoolName} is ready</h2>
      <p><strong>{state.adminEmail}</strong> can sign in with the initial password you set.</p>
      <Link className="action-link" href="/">Back to your schools</Link>
    </section>
  );

  function field(name: string, hint?: string) {
    const invalid = state.status === "error" && state.field === name;
    const description = [hint, invalid && "registration-error"].filter(Boolean).join(" ");
    return { name, "aria-invalid": invalid || undefined, "aria-describedby": description || undefined };
  }

  return (
    <section className="panel" aria-label="New school details">
      <form className="stack school-registration-form" action={action} ref={form} onReset={event => event.preventDefault()}>
        <fieldset>
          <legend>School details</legend>
          <label>School name<input {...field("schoolName")} required maxLength={100} autoComplete="organization" /></label>
          <label>School address<input {...field("slug", "school-address-hint")} required maxLength={60} autoCapitalize="none" spellCheck={false} /></label>
          <p className="field-hint" id="school-address-hint">Use a short address such as greenwood-school.</p>
          <label>Time zone<input {...field("timeZone")} defaultValue="Asia/Kolkata" required maxLength={80} /></label>
        </fieldset>
        <fieldset>
          <legend>First HR administrator</legend>
          <label>Full name<input {...field("adminName")} required maxLength={100} autoComplete="name" /></label>
          <label>Work email<input {...field("adminEmail")} required type="email" maxLength={254} autoComplete="username" /></label>
          <label>Initial password<input {...field("password", "admin-password-hint")} required type="password" minLength={12} maxLength={128} autoComplete="new-password" /></label>
          <p className="field-hint" id="admin-password-hint">Use at least 12 characters. Share this password privately with the administrator.</p>
        </fieldset>
        {state.status === "error" && <p className="message" id="registration-error" role="alert">{state.message}</p>}
        <button disabled={pending}>{pending ? "Registering school…" : "Register school"}</button>
      </form>
    </section>
  );
}
