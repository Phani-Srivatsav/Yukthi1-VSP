import Link from "next/link";
import { notFound } from "next/navigation";
import { readAttendanceCalendar } from "../../../../lib/attendance";
import { attendanceLabels } from "../../../../lib/attendance-csv";
import type { AttendanceEntry } from "../../../../lib/attendance-csv";
import { readStaff, requireOrganization } from "../../../../lib/organizations";
import { readCorrectionHistory } from "../../../../lib/attendance-corrections";
import { campusTime, readAttendanceActivity, schoolDate, type AttendanceActivity } from "../../../../lib/campus-attendance";
import { correctionLabels } from "./corrections/request-details";
import { checkInOnCampus } from "./leave/actions";
import { CampusCheckInButton } from "./leave/forms";
import { getDatabase } from "../../../../lib/database";

const monthPattern = /^[1-9]\d{3}-(0[1-9]|1[0-2])$/;
const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const statusInitials = { present: "P", absent: "A", missing_checkout: "M" } as const;
const dayFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const monthFormat = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });

function formatMonth(month: string) {
  return monthFormat.format(new Date(month + "-01T00:00:00Z"));
}

function Calendar({ month, records, activity, dayPath, holidays }: {
  month: string;
  records: AttendanceEntry[];
  activity: AttendanceActivity[];
  dayPath: string;
  holidays: { date: string; name: string }[];
}) {
  const [year, number] = month.split("-").map(Number);
  const firstDay = (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const byDay = new Map(records.map(record => [record.workDate, record]));
  const activityByDay = new Map(activity.map(item => [item.workDate, item]));
  const holidaysByDay = new Map(holidays.map(item => [item.date, item.name]));
  return (
    <>
      <div className="calendar-weekdays" aria-hidden="true">{dayNames.map((day) => <span key={day}>{day}</span>)}</div>
      <ol className="attendance-calendar" style={{ "--first-day": firstDay + 1 } as React.CSSProperties}>
        {Array.from({ length: days }, (_, index) => {
          const day = index + 1;
          const date = `${month}-${String(day).padStart(2, "0")}`;
          const record = byDay.get(date);
          const item = activityByDay.get(date);
          const holiday = holidaysByDay.get(date);
          const leave = item?.leaveState === "approved" ? "Approved leave" : item?.leaveState === "pending" ? "Leave pending" : "";
          const summary = [dayFormat.format(new Date(date + "T00:00:00Z")), record && attendanceLabels[record.status],
            item?.checkedInAt && "Campus check-in", leave, holiday].filter(Boolean).join(", ");
          return (
            <li key={day} className={`calendar-day ${record?.status ?? (item ? "activity-day" : "unrecorded")}`}>
              {record || item ? <Link className="calendar-day-link" href={`${dayPath}/${date}`} aria-label={summary}>
                <span className="calendar-date">{day}</span>
                {record && <>
                  <span className="calendar-status">{attendanceLabels[record.status]}</span>
                  <span className="calendar-status-initial" aria-hidden="true">{statusInitials[record.status]}</span>
                  {record.checkIn && <span className="calendar-punch">{record.checkIn}{record.checkOut ? "-" + record.checkOut : ""}</span>}
                </>}
                {(item?.checkedInAt || leave) && <span className="calendar-activity" aria-hidden="true">
                  {item?.checkedInAt && <span className="calendar-chip campus"><span>Campus check-in</span><abbr title="Campus check-in">C</abbr></span>}
                  {leave && <span className={`calendar-chip ${item?.leaveState}`}><span>{leave}</span><abbr title={leave}>{item?.leaveState === "approved" ? "L" : "L?"}</abbr></span>}
                </span>}
              </Link> : <span className="calendar-date">{day}</span>}
              {holiday && <span className="calendar-holiday" title={holiday} aria-label={`Holiday on ${date}: ${holiday}`}>
                <span>{holiday}</span><abbr title={holiday}>H</abbr>
              </span>}
            </li>
          );
        })}
      </ol>
      <ul className="calendar-legend" aria-label="Calendar status key">
        {Object.entries(statusInitials).map(([status, initial]) => (
          <li key={status}><span className={status}>{initial}</span>{attendanceLabels[status as AttendanceEntry["status"]]}</li>
        ))}
        {activity.some(item => item.checkedInAt) && <li><span className="calendar-chip campus">C</span>Campus check-in</li>}
        {activity.some(item => item.leaveState === "approved") && <li><span className="calendar-chip approved">L</span>Approved leave</li>}
        {activity.some(item => item.leaveState === "pending") && <li><span className="calendar-chip pending">L?</span>Leave pending</li>}
        {holidays.length > 0 && <li><span className="calendar-chip holiday">H</span>School holiday</li>}
      </ul>
      {holidays.length > 0 && <details className="calendar-records"><summary>School holidays this month</summary>
        <ul>{holidays.map(item => <li key={item.date}>{dayFormat.format(new Date(item.date + "T00:00:00Z"))} · {item.name}</li>)}</ul>
      </details>}
      {records.length > 0 && <details className="calendar-records">
        <summary>View daily punches</summary>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Daily attendance records">
          <table className="attendance-table">
            <thead><tr><th scope="col">Date</th><th scope="col">Status</th><th scope="col">In</th><th scope="col">Out</th></tr></thead>
            <tbody>{records.map((record) => (
              <tr key={record.workDate}>
                <td><Link href={`${dayPath}/${record.workDate}`}>{dayFormat.format(new Date(record.workDate + "T00:00:00Z"))}</Link></td>
                <td>{attendanceLabels[record.status]}</td><td>{record.checkIn ?? "—"}</td><td>{record.checkOut ?? "—"}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </details>}
    </>
  );
}

export default async function AttendancePage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ employee?: string | string[]; month?: string | string[] }>;
}) {
  const { slug } = await params;
  const access = await requireOrganization(slug);
  const { employee, month } = await searchParams;
  const isHR = access.roles.includes("hr_admin");
  const staffWide = isHR || access.roles.includes("payroll_admin");
  const team = access.roles.includes("manager");
  if (!staffWide && !team && !access.roles.includes("employee")) notFound();
  const staff = await readStaff(access);
  const active = employee === undefined ? staff[0] : staff.find((person) => person.employeeId === employee);
  if (employee !== undefined && !active) notFound();
  if (month && (typeof month !== "string" || !monthPattern.test(month))) notFound();
  const calendar = active ? await readAttendanceCalendar(access, active.employeeId, month) : undefined;
  const workspacePath = `/schools/${encodeURIComponent(slug)}`;
  const path = workspacePath + "/attendance";
  const dayPath = active ? `${path}/${encodeURIComponent(active.employeeId)}` : "";
  const isOwnCalendar = access.roles.includes("employee") && active?.userId === access.userId;
  const today = schoolDate(access.timeZone);
  const selectedMonth = calendar?.selectedMonth ?? today.slice(0, 7);
  const [calendarYear, calendarMonth] = selectedMonth.split("-").map(Number);
  const monthEnd = new Date(Date.UTC(calendarYear, calendarMonth, 0)).toISOString().slice(0, 10);
  const [activity, requests, todayActivity, holidays] = await Promise.all([
    active ? readAttendanceActivity(access, active.employeeId, selectedMonth + "-01", monthEnd) : [],
    active && isOwnCalendar ? readCorrectionHistory(access, active.employeeId) : [],
    active && isOwnCalendar && !today.startsWith(selectedMonth)
      ? readAttendanceActivity(access, active.employeeId, today, today) : [],
    getDatabase().query<{ date: string; name: string }>(`
      SELECT work_date::text AS date, name FROM school_holidays WHERE organization_id = $1
        AND work_date BETWEEN $2 AND $3 ORDER BY work_date
    `, [access.id, selectedMonth + "-01", monthEnd]).then(result => result.rows),
  ]);
  const todayCheckIn = (today.startsWith(selectedMonth) ? activity : todayActivity).find(item => item.workDate === today)?.checkedInAt;
  const heading = staffWide ? "Staff attendance" : team ? "Team attendance" : "My attendance";
  const exceptions = calendar?.records.filter((record) => record.status === "missing_checkout") ?? [];

  return (
    <main className="workspace attendance">
      <header className="attendance-heading attendance-toolbar">
        <div>
          <Link href={workspacePath}>{access.name}</Link>
          <h1>{heading}</h1>
          <p>{staffWide ? "Review the attendance recorded for school staff." : team ? "Review attendance for the people assigned to you." : "Check your recorded workdays and punches."}</p>
        </div>
        <div className="attendance-actions">
          {isHR && <Link href={path + "/overview"}>Attendance overview</Link>}
          {isHR && <Link className="action-link" href={path + "/import"}>Import attendance</Link>}
          {team && <Link href={path + "/corrections"}>Correction requests</Link>}
          {(isOwnCalendar || team) && <Link className="action-link" href={path + "/leave"}>{team ? "Review leave requests" : "Request leave"}</Link>}
        </div>
      </header>

      {isOwnCalendar && <section className="panel attendance-entry" id="campus-check-in" aria-labelledby="campus-heading">
        <div>
          <h2 id="campus-heading">Campus check-in</h2>
          {todayCheckIn ? <p role="status">You checked in at <strong>{campusTime(todayCheckIn, access.timeZone)}</strong> today.</p>
            : <p>Confirm you’re on campus. Your check-in is recorded separately from imported punches.</p>}
        </div>
        {todayCheckIn ? <Link href={`${dayPath}/${today}`}>View today’s check-in</Link>
          : <form action={checkInOnCampus.bind(null, slug)}><CampusCheckInButton /></form>}
      </section>}

      {active ? (
        <section className="panel calendar-panel" aria-labelledby="calendar-heading">
          <div className="attendance-toolbar">
            <div><h2 id="calendar-heading">{formatMonth(selectedMonth)}</h2>
              <p>{active.name} · {active.jobTitle}</p>
            </div>
            <div className="calendar-filters">
              {staff.length > 1 && (
                <form action={path} className="inline-form">
                  <label>Staff member
                    <select name="employee" defaultValue={active.employeeId}>
                      {staff.map((person) => <option key={person.employeeId} value={person.employeeId}>{person.name}</option>)}
                    </select>
                  </label>
                  <button className="secondary">View</button>
                </form>
              )}
              <form action={path} className="inline-form">
                <input type="hidden" name="employee" value={active.employeeId} />
                <label>Month<input type="month" name="month" defaultValue={selectedMonth} required /></label>
                <button className="secondary">View month</button>
              </form>
            </div>
          </div>
          {exceptions.length > 0 && (
            <div className="attendance-exceptions">
              <strong>Missing checkout</strong>
              {exceptions.map((record) => (
                <Link key={record.workDate} href={`${dayPath}/${record.workDate}`}>
                  {dayFormat.format(new Date(record.workDate + "T00:00:00Z"))}
                </Link>
              ))}
            </div>
          )}
          <Calendar month={selectedMonth} records={calendar?.records ?? []} activity={activity} dayPath={dayPath} holidays={holidays} />
          {!calendar?.records.length && <p className="attendance-empty">No biometric punches were imported for this month.</p>}
        </section>
      ) : <section className="panel"><p>No staff records are assigned to this view yet.</p></section>}
      {requests.length > 0 && (
        <section className="panel" aria-labelledby="my-corrections-heading">
          <h2 id="my-corrections-heading">My correction requests</h2>
          <ul className="correction-recent">
            {requests.slice(0, 5).map((item) => (
              <li key={item.id}>
                <Link href={`${dayPath}/${item.workDate}`}>{dayFormat.format(new Date(item.workDate + "T00:00:00Z"))}</Link>
                <span className={`correction-state ${item.state}`}>{correctionLabels[item.state]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
