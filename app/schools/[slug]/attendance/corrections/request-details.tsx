import { attendanceLabels } from "../../../../../lib/attendance-csv";
import type { Correction } from "../../../../../lib/attendance-corrections";
import type { AttendanceStatus } from "../../../../../lib/attendance-csv";

export const correctionLabels = {
  pending: "Awaiting manager",
  approved: "Approved",
  declined: "Declined",
  clarification: "Clarification requested",
} as const;

export const correctionDay = new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
});

export function Punches({ title, status, checkIn, checkOut }: {
  title: string; status: AttendanceStatus; checkIn: string | null; checkOut: string | null;
}) {
  return (
    <div className="punch-summary">
      <h3>{title}</h3>
      <dl>
        <dt>Status</dt><dd>{attendanceLabels[status]}</dd>
        <dt>Check-in</dt><dd>{checkIn ?? "—"}</dd>
        <dt>Checkout</dt><dd>{checkOut ?? "—"}</dd>
      </dl>
    </div>
  );
}

export function RequestDetails({ item, timeZone }: { item: Correction; timeZone: string }) {
  const time = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone });
  return (
    <>
      <div className="correction-comparison">
        <Punches title="Before request" status={item.originalStatus} checkIn={item.originalCheckIn} checkOut={item.originalCheckOut} />
        <Punches title="Requested change" status={item.requestedStatus} checkIn={item.requestedCheckIn} checkOut={item.requestedCheckOut} />
      </div>
      <dl className="correction-notes">
        <dt>Reason</dt><dd>{item.reason}</dd>
        <dt>Submitted</dt><dd>{time.format(item.createdAt)}</dd>
        {item.reviewedAt && <><dt>Reviewed by</dt><dd>{item.reviewer} · {time.format(item.reviewedAt)}</dd></>}
        {item.reviewNote && <><dt>Manager note</dt><dd>{item.reviewNote}</dd></>}
      </dl>
    </>
  );
}
