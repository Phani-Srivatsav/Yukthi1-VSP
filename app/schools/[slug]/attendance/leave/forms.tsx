"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { decideLeaveRequest, sendLeaveRequest } from "./actions";

export function CampusCheckInButton() {
  const { pending } = useFormStatus();
  return <button disabled={pending}>{pending ? "Checking in…" : "Check in on campus"}</button>;
}

export function LeaveRequestForm({ slug, kinds }: { slug: string; kinds: Array<[string, string]> }) {
  const [state, action, pending] = useActionState(sendLeaveRequest.bind(null, slug), { error: "" });
  return (
    <form className="correction-form" action={action} onReset={event => event.preventDefault()}>
      <label>Leave type
        <select name="kind" required>
          <option value="">Choose a type</option>
          {kinds.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <div className="punch-inputs leave-dates">
        <label>Start date<input type="date" name="startsOn" required /></label>
        <label>End date<input type="date" name="endsOn" required /></label>
      </div>
      <label>Note to manager (optional)<textarea name="reason" rows={3} maxLength={500} /></label>
      {state.error && <p className="message" role="alert">{state.error}</p>}
      <button disabled={pending}>{pending ? "Sending…" : "Send leave request"}</button>
    </form>
  );
}

export function LeaveReviewForm({ slug, id }: { slug: string; id: number }) {
  const [state, action, pending] = useActionState(decideLeaveRequest.bind(null, slug, id), { error: "" });
  return (
    <form className="correction-form" action={action} onReset={event => event.preventDefault()}>
      <label>Note to employee<textarea name="note" rows={2} maxLength={500} aria-describedby={`leave-note-${id}`} /></label>
      <p className="field-hint" id={`leave-note-${id}`}>Required when declining.</p>
      {state.error && <p className="message" role="alert">{state.error}</p>}
      <div className="attendance-actions">
        <button name="decision" value="approved" disabled={pending}>Approve leave</button>
        <button className="secondary" name="decision" value="declined" disabled={pending}>Decline leave</button>
      </div>
    </form>
  );
}
