import Link from "next/link";
import { notFound } from "next/navigation";
import { readAttendanceDay } from "../../../../../../lib/attendance";
import { readCorrectionHistory } from "../../../../../../lib/attendance-corrections";
import { isAttendanceDate } from "../../../../../../lib/attendance-csv";
import { campusTime, readAttendanceActivity } from "../../../../../../lib/campus-attendance";
import { readStaff, requireOrganization } from "../../../../../../lib/organizations";
import { CorrectionForm } from "../../corrections/forms";
import { correctionDay, correctionLabels, Punches, RequestDetails } from "../../corrections/request-details";

export default async function AttendanceDay({ params, searchParams }: {
  params: Promise<{ slug: string; employeeId: string; workDate: string }>;
  searchParams: Promise<{ result?: string }>;
}) {
  const { slug, employeeId, workDate } = await params;
  const access = await requireOrganization(slug);
  if (!isAttendanceDate(workDate)) notFound();

  const [staff] = await readStaff(access, employeeId);
  if (!staff) notFound();
  const isOwner = access.roles.includes("employee") && staff.userId === access.userId;
  const isManager = access.roles.includes("manager") && staff.managerId === access.userId;
  const [day, history, [activity]] = await Promise.all([
    readAttendanceDay(access, employeeId, workDate),
    isOwner || isManager ? readCorrectionHistory(access, employeeId, workDate) : [],
    readAttendanceActivity(access, employeeId, workDate, workDate),
  ]);
  if (!day && !activity) notFound();

  const { result } = await searchParams;
  const latest = history[0];
  const pending = latest?.state === "pending";
  const clarification = latest?.state === "clarification";
  const calendarPath = `/schools/${encodeURIComponent(slug)}/attendance?employee=${encodeURIComponent(employeeId)}&month=${workDate.slice(0, 7)}`;
  const defaultStatus = clarification ? latest.requestedStatus : "present";
  const defaultStart = clarification ? latest.requestedCheckIn : day?.checkIn;
  const defaultEnd = clarification ? latest.requestedCheckOut : day?.checkOut;

  return (
    <main className="workspace attendance">
      <header className="attendance-heading">
        <Link href={calendarPath}>Back to attendance</Link>
        <h1>{correctionDay.format(new Date(workDate + "T00:00:00Z"))}</h1>
        <p>{staff.name} · {staff.jobTitle}</p>
      </header>
      {result && <p className="message" role="status">{result === "submitted" ? "Request sent to your manager." : "A request for this date is already awaiting review."}</p>}
      {day && <section className="panel" aria-labelledby="record-heading">
        <h2 id="record-heading">Attendance record</h2>
        <div className="correction-comparison">
          <Punches title="Current record" status={day.status} checkIn={day.checkIn} checkOut={day.checkOut} />
          {day.originalStatus !== day.status || day.originalCheckIn !== day.checkIn || day.originalCheckOut !== day.checkOut
            ? <Punches title="Original import" status={day.originalStatus} checkIn={day.originalCheckIn} checkOut={day.originalCheckOut} />
            : null}
        </div>
        <p>Imported from {day.fileName} · row {day.sourceLine}</p>
      </section>}
      {activity && <section className="panel" aria-labelledby="activities-heading">
        <h2 id="activities-heading">Campus and leave activity</h2>
        {activity.checkedInAt && <p><strong>Campus check-in</strong> · {campusTime(activity.checkedInAt, access.timeZone)} · Self-reported</p>}
        {activity.leaveState && <p className={`correction-state ${activity.leaveState}`}>{activity.leaveState === "approved" ? "Approved leave" : "Leave pending"}</p>}
        {!day && <p>No biometric punches were imported for this date.</p>}
      </section>}
      {day && isOwner && (
        <section className="panel" aria-labelledby="request-heading">
          <h2 id="request-heading">{clarification ? "Respond to your manager" : "Request a correction"}</h2>
          {pending ? <p>Your manager is reviewing this request. You can track it below.</p>
            : !staff.managerId ? <p>Ask HR to assign your manager so you can send a correction request.</p>
              : <>
                {clarification && <p className="message"><strong>Manager note. </strong>{latest.reviewNote}</p>}
                <CorrectionForm slug={slug} employeeId={employeeId} date={workDate} resubmitting={clarification}
                  defaults={{ status: defaultStatus, checkIn: defaultStart ?? "", checkOut: defaultEnd ?? "" }} />
              </>}
        </section>
      )}
      {history.length > 0 && (
        <section className="correction-section" aria-labelledby="history-heading">
          <h2 id="history-heading">Request history</h2>
          {history.map((item) => (
            <article key={item.id} className="panel correction-card">
              <h3 className={`correction-state ${item.state}`}>{correctionLabels[item.state]}</h3>
              <RequestDetails item={item} timeZone={access.timeZone} />
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
