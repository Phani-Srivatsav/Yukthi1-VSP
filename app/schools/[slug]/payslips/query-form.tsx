"use client";

import { useActionState, useState } from "react";

type FormState = { error: string };

export function SalaryQueryForm({ action, options }: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  options?: Array<[string, string]>;
}) {
  const [state, submit, pending] = useActionState(action, { error: "" });
  const [message, setMessage] = useState("");
  const [component, setComponent] = useState(options?.[0]?.[0] ?? "");
  const selectedComponent = options?.some(([id]) => id === component) ? component : options?.[0]?.[0];

  return (
    <form action={submit} className="correction-form" onReset={event => event.preventDefault()}>
      {options && <label>Payslip item
        <select name="component" value={selectedComponent} onChange={event => setComponent(event.target.value)} required>
          {options.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>}
      <label>{options ? "Your question" : "Reply to employee"}
        <textarea name="message" value={message} onChange={event => setMessage(event.target.value)} rows={3} required maxLength={1000} />
      </label>
      {state.error && <p className="message" role="alert">{state.error}</p>}
      <button disabled={pending}>{pending ? "Sending…" : options ? "Send query" : "Send reply and resolve"}</button>
    </form>
  );
}
