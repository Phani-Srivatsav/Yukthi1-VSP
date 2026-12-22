import { getDatabase } from "../../../../lib/database";
import { requireOrganization } from "../../../../lib/organizations";
import { schoolDate } from "../../../../lib/campus-attendance";

export default async function LeadershipPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ month?: string }>;
}) {
  const { slug } = await params;
  const access = await requireOrganization(slug, "leadership");
  const { month } = await searchParams;
  const selected = typeof month === "string" && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(month)
    ? month : schoolDate(access.timeZone).slice(0, 7);
  const { rows: [snapshot] } = await getDatabase().query<{
    staff: number; present: number; absent: number; missing: number; checkIns: number; approved: number; pending: number;
    periodStart: string | null; periodEnd: string | null; payrollState: string | null;
  }>(`
    WITH dates AS (SELECT $2::date AS starts, ($2::date + interval '1 month')::date AS ends),
    attendance AS (
      SELECT count(*) FILTER (WHERE status = 'present')::integer AS present,
             count(*) FILTER (WHERE status = 'absent')::integer AS absent,
             count(*) FILTER (WHERE status = 'missing_checkout')::integer AS missing
      FROM effective_attendance_records, dates WHERE organization_id = $1 AND work_date >= starts AND work_date < ends
    ), leaves AS (
      SELECT count(*) FILTER (WHERE state = 'approved')::integer AS approved,
             count(*) FILTER (WHERE state = 'pending')::integer AS pending
      FROM leave_requests, dates WHERE organization_id = $1 AND starts_on < ends AND ends_on >= starts AND withdrawn_at IS NULL
    ), period AS (
      SELECT p.starts_on::text AS "periodStart", p.ends_on::text AS "periodEnd",
             (SELECT state FROM payroll_revisions r WHERE r.organization_id = $1 AND r.period_id = p.id
                AND state IN ('pending', 'approved') ORDER BY version DESC LIMIT 1) AS "payrollState"
      FROM payroll_periods p WHERE p.organization_id = $1 ORDER BY starts_on DESC LIMIT 1
    )
    SELECT (SELECT count(*)::integer FROM staff_profiles WHERE organization_id = $1) AS staff,
           (SELECT count(*)::integer FROM campus_check_ins
              WHERE organization_id = $1 AND work_date >= starts AND work_date < ends) AS "checkIns",
           attendance.*, leaves.*, period.*
    FROM dates CROSS JOIN attendance CROSS JOIN leaves LEFT JOIN period ON true
  `, [access.id, selected + "-01"]);
  const status = snapshot.payrollState === "approved" ? "Approved and locked"
    : snapshot.payrollState === "pending" ? "Awaiting approval" : snapshot.periodStart ? "In preparation" : "No period configured";

  return <main className="workspace attendance">
    <header className="attendance-heading attendance-toolbar">
      <div><h1>Leadership overview</h1><p>School-wide staffing, attendance, leave, and payroll progress.</p></div>
      <form className="inline-form"><label>Attendance and leave month
        <input type="month" name="month" defaultValue={selected} required /></label><button className="secondary">View month</button>
      </form>
    </header>
    <dl className="workspace-metrics" aria-label="Leadership totals">
      <div className="panel"><dt>Staff profiles</dt><dd>{snapshot.staff}</dd></div>
      <div className="panel"><dt>Biometric days present</dt><dd>{snapshot.present}</dd></div>
      <div className="panel"><dt>Campus check-ins</dt><dd>{snapshot.checkIns}</dd></div>
    </dl>
    <div className="attendance-dashboard-grid">
      <section className="panel"><h2>Biometric attendance</h2><dl className="metric-breakdown">
        <div><dt>Days absent</dt><dd>{snapshot.absent}</dd></div>
        <div><dt>Missing checkouts</dt><dd>{snapshot.missing}</dd></div>
      </dl></section>
      <section className="panel"><h2>Leave requests</h2><dl className="metric-breakdown">
        <div><dt>Approved</dt><dd>{snapshot.approved}</dd></div>
        <div><dt>Pending</dt><dd>{snapshot.pending}</dd></div>
      </dl></section>
      <section className="panel"><h2>Latest payroll period</h2><p><strong>{status}</strong></p>
        {snapshot.periodStart && <p>{snapshot.periodStart} to {snapshot.periodEnd}</p>}
      </section>
    </div>
  </main>;
}
