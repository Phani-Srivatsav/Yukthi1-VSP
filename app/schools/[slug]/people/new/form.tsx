"use client";

import { useActionState } from "react";
import { addEmployee } from "./actions";

export function EmployeeForm({ slug, managers }: { slug: string; managers: { id: number; name: string }[] }) {
  const [state, action, pending] = useActionState(addEmployee.bind(null, slug), { error: "" });
  return <form action={action} className="stack employee-entry-form" onReset={event => event.preventDefault()}>
    <div className="employee-entry-fields">
      <label>First name<input name="firstName" autoComplete="given-name" required maxLength={100} /></label>
      <label>Last name (optional)<input name="lastName" autoComplete="family-name" maxLength={100} /></label>
      <label>Employee ID<input name="code" required maxLength={20} /></label>
      <label>Work email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
      <label>Department<input name="department" required maxLength={100} /></label>
      <label>Designation<input name="designation" required maxLength={100} /></label>
      <label>Joining date<input name="joiningDate" type="date" required /></label>
      <label>Reporting manager (optional)
        <select name="manager" defaultValue="">
          <option value="">Unassigned</option>
          {managers.map(manager => <option key={manager.id} value={manager.id}>{manager.name}</option>)}
        </select>
      </label>
    </div>
    {state.error && <p className="message" role="alert">{state.error}</p>}
    <button disabled={pending}>{pending ? "Saving…" : "Save employee"}</button>
  </form>;
}
