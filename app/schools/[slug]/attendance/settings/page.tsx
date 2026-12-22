import Link from "next/link";
import { requireOrganization, readStaff } from "../../../../../lib/organizations";
import { getDatabase } from "../../../../../lib/database";
import { leaveKinds } from "../../../../../lib/campus-attendance";
import { saveAttendanceSettings } from "./actions";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
type Settings = { weekdays: number[]; personal: number | null; sick: number | null; other: number | null };

function Weekdays({ selected }: { selected: number[] }) {
  return <fieldset className="schedule-weekdays"><legend>Workdays</legend>
    {weekdays.map((day, index) => <label key={day}>
      <input type="checkbox" name="weekday" value={index + 1} defaultChecked={selected.includes(index + 1)} />{day}
    </label>)}
  </fieldset>;
}

export default async function AttendanceSettingsPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ result?: string; employee?: string }>;
}) {
  const { slug } = await params;
  const access = await requireOrganization(slug, "hr_admin");
  const { result, employee } = await searchParams;
  const db = getDatabase();
  const [{ rows: [settings] }, { rows: holidays }, staff] = await Promise.all([
    db.query<Settings>(`SELECT weekdays, personal_days AS personal, sick_days AS sick, other_days AS other
      FROM school_attendance_settings WHERE organization_id = $1`, [access.id]),
    db.query<{ date: string; name: string }>("SELECT work_date::text AS date, name FROM school_holidays WHERE organization_id = $1 ORDER BY work_date DESC", [access.id]),
    readStaff(access),
  ]);
  const selected = staff.find(person => person.employeeId === employee) ?? staff[0];
  const { rows: [override] } = selected ? await db.query<{ weekdays: number[] }>(
    "SELECT weekdays FROM staff_work_schedules WHERE organization_id = $1 AND employee_id = $2", [access.id, selected.employeeId],
  ) : { rows: [] };
  const defaultDays = settings?.weekdays ?? [1, 2, 3, 4, 5];
  const school = `/schools/${encodeURIComponent(slug)}`;

  return <main className="workspace attendance">
    <header className="attendance-heading"><Link href={school + "/attendance/overview"}>Attendance overview</Link>
      <h1>Attendance settings</h1><p>Manage the school calendar, staff schedules, and annual leave allowances.</p></header>
    {result && <p className="message" role={result === "saved" ? "status" : "alert"}>
      {result === "saved" ? "Attendance settings saved." : "Check your entries and try again."}
    </p>}
    <div className="attendance-dashboard-grid">
      <section className="panel"><h2>School workweek</h2>
        <form className="correction-form" action={saveAttendanceSettings.bind(null, slug, "school")}>
          <Weekdays selected={defaultDays} /><button>Save workweek</button>
        </form>
      </section>
      <section className="panel"><h2>Staff work schedules</h2>
        {selected ? <>
          <form className="inline-form"><label>Staff member
            <select name="employee" defaultValue={selected.employeeId}>{staff.map(person =>
              <option key={person.employeeId} value={person.employeeId}>{person.name}</option>)}</select>
          </label><button className="secondary">View schedule</button></form>
          <form className="correction-form" key={selected.employeeId} action={saveAttendanceSettings.bind(null, slug, "staff")}>
            <input type="hidden" name="employee" value={selected.employeeId} />
            <p>{override ? "Custom workweek" : "Uses the school workweek"}</p>
            <Weekdays selected={override?.weekdays ?? defaultDays} />
            <div className="attendance-actions"><button name="mode" value="custom">Save staff schedule</button>
              {override && <button className="secondary" name="mode" value="default">Use school workweek</button>}</div>
          </form>
        </> : <p>No staff profiles available.</p>}
      </section>
      <section className="panel"><h2>School holidays</h2>
        <form className="correction-form" action={saveAttendanceSettings.bind(null, slug, "holiday")}>
          <label>Date<input type="date" name="date" required /></label>
          <label>Holiday name<input name="name" maxLength={100} required /></label>
          <button>Save holiday</button>
        </form>
        {holidays.length > 0 && <ul className="workspace-feed">{holidays.map(holiday => <li key={holiday.date}>
          <div><strong>{holiday.name}</strong><p>{holiday.date}</p></div>
          <form action={saveAttendanceSettings.bind(null, slug, "remove-holiday")}>
            <input type="hidden" name="date" value={holiday.date} /><button className="secondary" aria-label={`Remove ${holiday.name} on ${holiday.date}`}>Remove</button>
          </form>
        </li>)}</ul>}
      </section>
      <section className="panel"><h2>Annual leave allowance</h2>
        <p>Set workdays per calendar year. Leave a field blank for an unrestricted category.</p>
        <form className="correction-form" action={saveAttendanceSettings.bind(null, slug, "policy")}>
          {(Object.keys(leaveKinds) as (keyof typeof leaveKinds)[]).map(kind => <label key={kind}>{leaveKinds[kind]}
            <input type="number" name={kind} min={0} max={366} defaultValue={settings?.[kind] ?? ""} />
          </label>)}<button>Save leave allowance</button>
        </form>
      </section>
    </div>
  </main>;
}
