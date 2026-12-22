"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { importEmployees } from "./actions";

export function EmployeeImportForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState(importEmployees.bind(null, slug), { error: "" });
  const [fileChanged, setFileChanged] = useState(false);
  if (state.imported) return <div role="status">
    <h2>{state.imported} employee {state.imported === 1 ? "record" : "records"} imported</h2>
    <p>Imported employees are pending activation.</p>
    <Link className="action-link" href={`/schools/${encodeURIComponent(slug)}/people`}>View people records</Link>
  </div>;

  return <form className="stack employee-entry-form" action={action} onReset={event => event.preventDefault()}>
    <label>Employee CSV<input name="csv" type="file" accept=".csv,text/csv" required onChange={() => setFileChanged(true)} /></label>
    <button name="intent" value="preview" disabled={pending} onClick={() => setFileChanged(false)}>Preview CSV</button>
    {pending && <p role="status">Checking employee records…</p>}
    {state.error && !fileChanged && <p className="message" role="alert">{state.error}</p>}
    {state.preview && !fileChanged && <div>
      <h2>Import preview</h2>
      <ul className="payroll-list">{state.preview.map(item => <li key={item.row}>
        <div><strong>{item.name || `Employee row ${item.row}`}</strong><span>{item.error ?? item.code}</span></div>
      </li>)}</ul>
    </div>}
    {state.digest && !fileChanged && <button name="intent" value="confirm" disabled={pending}>Confirm import</button>}
  </form>;
}
