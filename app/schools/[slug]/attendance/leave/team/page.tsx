import Link from "next/link";
import { getDatabase } from "../../../../../../lib/database";
import { requireOrganization } from "../../../../../../lib/organizations";
import { schoolDate } from "../../../../../../lib/campus-attendance";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const monthLabel = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
const dayLabel = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

export default async function TeamLeavePage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ month?: string }>;
}) {
  const { slug } = await params;
  const access = await requireOrganization(slug, "manager");
  const { month } = await searchParams;
  const selected = typeof month === "string" && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(month)
    ? month : schoolDate(access.timeZone).slice(0, 7);
  const [year, monthNumber] = selected.split("-").map(Number);
  const first = new Date(Date.UTC(year, monthNumber - 1, 1));
  const last = new Date(Date.UTC(year, monthNumber, 0));
  const path = `/schools/${encodeURIComponent(slug)}/attendance/leave`;
  const { rows } = await getDatabase().query<{ id: number; day: string; name: string; state: string }>(`
    SELECT l.id, d.work_date::text AS day, u.display_name AS name, l.state
    FROM leave_requests l
    JOIN staff_profiles s USING (organization_id, employee_id)
    JOIN app_users u ON u.id = s.user_id
    CROSS JOIN LATERAL attendance_workdays(l.organization_id, l.employee_id,
      greatest(l.starts_on, $3::date), least(l.ends_on, $4::date)) d
    WHERE l.organization_id = $1 AND s.manager_user_id = $2 AND l.requested_by <> $2
      AND l.state IN ('approved', 'pending') AND l.withdrawn_at IS NULL
      AND l.starts_on <= $4 AND l.ends_on >= $3
    ORDER BY d.work_date, u.display_name, l.id
  `, [access.id, access.userId, selected + "-01", last.toISOString().slice(0, 10)]);
  const requests = new Map<number, { name: string; state: string; days: string[] }>();
  for (const row of rows) {
    const request = requests.get(row.id) ?? { name: row.name, state: row.state, days: [] };
    request.days.push(dayLabel.format(new Date(row.day + "T00:00:00Z")));
    requests.set(row.id, request);
  }

  return <main className="workspace attendance">
    <header className="attendance-heading">
      <Link href={path}>Leave requests</Link>
      <h1>Team leave calendar</h1>
      <p>Approved and pending leave for staff assigned to you, shown on their scheduled workdays.</p>
    </header>
    <section className="panel calendar-panel" aria-labelledby="team-month">
      <div className="attendance-toolbar">
        <h2 id="team-month">{monthLabel.format(first)}</h2>
        <form className="inline-form">
          <label>Month <input type="month" name="month" defaultValue={selected} required /></label>
          <button className="secondary">Show month</button>
        </form>
      </div>
      <div className="calendar-weekdays" aria-hidden="true">{weekdays.map(day => <span key={day}>{day}</span>)}</div>
      <ol className="attendance-calendar team-leave-grid" style={{ "--first-day": ((first.getUTCDay() + 6) % 7) + 1 } as React.CSSProperties}>
        {Array.from({ length: last.getUTCDate() }, (_, index) => {
          const day = index + 1;
          const dayKey = selected + "-" + String(day).padStart(2, "0");
          return <li key={dayKey} className="calendar-day">
            <span className="calendar-date">{day}</span>
            {rows.filter(row => row.day === dayKey).map(row => <Link key={row.id}
              className={`calendar-chip ${row.state}`} href={`${path}#leave-${row.id}`}
              aria-label={`${row.name}, ${row.state}, ${dayKey}`}
              title={`${row.name} · ${row.state}`}>{row.name}</Link>)}
          </li>;
        })}
      </ol>
      <ul className="team-leave-legend" aria-label="Leave status key">
        <li><span className="calendar-chip approved">Approved</span></li>
        <li><span className="calendar-chip pending">Pending</span></li>
      </ul>
      {!rows.length && <p>No approved or pending team leave this month.</p>}
    </section>
    {requests.size > 0 && <section className="panel">
      <h2>Leave this month</h2>
      <ul className="workspace-feed">{Array.from(requests, ([id, item]) => <li key={id}>
        <div><Link href={`${path}#leave-${id}`}>{item.name}</Link>
          <p>{item.days.length === 1 ? item.days[0] : `${item.days[0]} to ${item.days.at(-1)} · ${item.days.length} workdays`}</p></div>
        <span className={`calendar-chip ${item.state}`}>{item.state === "approved" ? "Approved" : "Pending"}</span>
      </li>)}</ul>
    </section>}
  </main>;
}
