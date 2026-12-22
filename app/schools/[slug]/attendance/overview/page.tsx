import Link from "next/link";
import { getDatabase } from "../../../../../lib/database";
import { requireOrganization } from "../../../../../lib/organizations";

export default async function AttendanceOverviewPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const access = await requireOrganization(slug, "hr_admin");
  const db = getDatabase();
  const path = `/schools/${encodeURIComponent(slug)}/attendance`;
  const [summary, exceptions, imports, requests] = await Promise.all([
    db.query<{ missing: number; corrections: number; leave: number }>(`
      SELECT (SELECT count(*)::integer FROM effective_attendance_records WHERE organization_id = $1 AND status = 'missing_checkout') AS missing,
             (SELECT count(*)::integer FROM attendance_corrections WHERE organization_id = $1 AND state = 'pending') AS corrections,
             (SELECT count(*)::integer FROM leave_requests WHERE organization_id = $1 AND state = 'pending' AND withdrawn_at IS NULL) AS leave
    `, [access.id]),
    db.query<{ employeeId: string; name: string; date: string }>(`
      SELECT a.employee_id AS "employeeId", u.display_name AS name, a.work_date::text AS date
      FROM effective_attendance_records a JOIN staff_profiles s USING (organization_id, employee_id)
      JOIN app_users u ON u.id = s.user_id
      WHERE a.organization_id = $1 AND a.status = 'missing_checkout' ORDER BY a.work_date DESC, a.employee_id LIMIT 15
    `, [access.id]),
    db.query<{ name: string; time: Date; inserted: number; skipped: number }>(`
      SELECT file_name AS name, confirmed_at AS time, inserted_count AS inserted, skipped_count AS skipped
      FROM attendance_imports WHERE organization_id = $1 AND confirmed_at IS NOT NULL ORDER BY confirmed_at DESC LIMIT 5
    `, [access.id]),
    db.query<{ id: string; kind: string; name: string; manager: string | null; time: Date }>(`
      SELECT queue.id, queue.kind, u.display_name AS name, manager.display_name AS manager, queue.created_at AS time
      FROM (
        SELECT id::text, organization_id, employee_id, created_at, 'Attendance correction' AS kind
        FROM attendance_corrections WHERE organization_id = $1 AND state = 'pending'
        UNION ALL
        SELECT id::text, organization_id, employee_id, created_at, 'Leave request' AS kind
        FROM leave_requests WHERE organization_id = $1 AND state = 'pending' AND withdrawn_at IS NULL
      ) queue JOIN staff_profiles s USING (organization_id, employee_id)
      JOIN app_users u ON u.id = s.user_id LEFT JOIN app_users manager ON manager.id = s.manager_user_id
      ORDER BY queue.created_at DESC, queue.kind, queue.id LIMIT 15
    `, [access.id]),
  ]);
  const counts = summary.rows[0];
  const timestamp = new Intl.DateTimeFormat("en-IN", { timeZone: access.timeZone, dateStyle: "medium", timeStyle: "short" });

  return <main className="workspace attendance">
    <header className="attendance-heading attendance-toolbar">
      <div><Link href={path}>Staff attendance</Link><h1>Attendance overview</h1>
        <p>Track biometric exceptions, open requests, and recent imports.</p></div>
      <div className="attendance-actions"><Link className="action-link" href={path + "/import"}>Import attendance</Link>
        <Link href={path + "/settings"}>Attendance settings</Link></div>
    </header>
    <dl className="workspace-metrics" aria-label="School attendance totals">
      <div className="panel"><dt>Missing checkouts</dt><dd>{counts.missing}</dd></div>
      <div className="panel"><dt>Pending corrections</dt><dd>{counts.corrections}</dd></div>
      <div className="panel"><dt>Pending leave requests</dt><dd>{counts.leave}</dd></div>
    </dl>
    <div className="attendance-dashboard-grid">
      <section className="panel"><h2>Missing checkout details</h2>
        {exceptions.rows.length ? <ul className="workspace-feed">{exceptions.rows.map(item =>
          <li key={item.employeeId + item.date}><Link href={`${path}/${encodeURIComponent(item.employeeId)}/${item.date}`}>{item.name}</Link>
            <time dateTime={item.date}>{item.date}</time></li>)}</ul> : <p>No unresolved missing checkouts.</p>}
        {counts.missing > 15 && <p>Showing the 15 most recent exceptions.</p>}
      </section>
      <section className="panel"><h2>Recent biometric imports</h2>
        {imports.rows.length ? <ul className="workspace-feed">{imports.rows.map((item, index) =>
          <li key={index}><div><strong>{item.name}</strong><p>{item.inserted} added · {item.skipped} skipped</p></div>
            <time dateTime={item.time.toISOString()}>{timestamp.format(item.time)}</time></li>)}</ul> : <p>No confirmed imports yet.</p>}
        <Link href={path + "/import"}>View import history</Link>
      </section>
      <section className="panel"><h2>Awaiting manager review</h2>
        {requests.rows.length ? <ul className="workspace-feed">{requests.rows.map(item =>
          <li key={item.kind + item.id}><div><strong>{item.kind} · {item.name}</strong>
            <p>{item.manager ? `Assigned to ${item.manager}` : "No manager assigned"}</p></div>
            <time dateTime={item.time.toISOString()}>{timestamp.format(item.time)}</time></li>)}</ul> : <p>No pending requests.</p>}
        {counts.corrections + counts.leave > 15 && <p>Showing the 15 most recent requests.</p>}
      </section>
    </div>
  </main>;
}
