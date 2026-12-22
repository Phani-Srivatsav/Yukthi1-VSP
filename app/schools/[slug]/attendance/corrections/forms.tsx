"use client";

import { useActionState, useState } from "react";
import { submitCorrection, submitReview } from "./actions";

const initialState = { error: "" };

export function CorrectionForm({ slug, employeeId, date, defaults, resubmitting }: {
  slug: string;
  employeeId: string;
  date: string;
  defaults: { status: "present" | "absent"; checkIn: string; checkOut: string };
  resubmitting: boolean;
}) {
  const [state, action, pending] = useActionState(submitCorrection.bind(null, slug, employeeId, date), initialState);
  const [status, setStatus] = useState(defaults.status);
  const [checkIn, setCheckIn] = useState(defaults.checkIn);
  const [checkOut, setCheckOut] = useState(defaults.checkOut);
  const [reason, setReason] = useState("");

  return (
    <form action={action} className="correction-form">
      <label>Corrected status
        <select name="status" value={status} onChange={(event) => setStatus(event.target.value === "absent" ? "absent" : "present")}>
          <option value="present">Present</option>
          <option value="absent">Absent</option>
        </select>
      </label>
      {status === "present" && (
        <div className="punch-inputs">
          <label>Check-in time<input type="time" name="checkIn" value={checkIn} onChange={(event) => setCheckIn(event.target.value)} required /></label>
          <label>Checkout time<input type="time" name="checkOut" value={checkOut} onChange={(event) => setCheckOut(event.target.value)} required /></label>
        </div>
      )}
      <label>{resubmitting ? "Reply to your manager" : "Reason for correction"}
        <textarea name="reason" value={reason} onChange={(event) => setReason(event.target.value)} rows={3} maxLength={500} required />
      </label>
      {state.error && <p className="message" role="alert">{state.error}</p>}
      <button disabled={pending}>{pending ? "Sending…" : resubmitting ? "Send revised request" : "Send request"}</button>
    </form>
  );
}

export function ReviewForm({ slug, id }: { slug: string; id: string }) {
  const [state, action, pending] = useActionState(submitReview.bind(null, slug, id), initialState);
  const [note, setNote] = useState("");
  return (
    <form action={action} className="correction-form">
      <label>Note to employee
        <textarea name="note" rows={2} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)}
          aria-describedby={`note-hint-${id}`} />
      </label>
      <p className="field-hint" id={`note-hint-${id}`}>Required to decline or ask for clarification.</p>
      {state.error && <p className="message" role="alert">{state.error}</p>}
      <div className="attendance-actions">
        <button name="decision" value="approved" disabled={pending}>Approve</button>
        <button className="secondary" name="decision" value="clarification" disabled={pending}>Ask for clarification</button>
        <button className="secondary" name="decision" value="declined" disabled={pending}>Decline</button>
      </div>
    </form>
  );
}
