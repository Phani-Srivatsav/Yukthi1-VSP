import Link from "next/link";
import { readCorrectionHistory, readManagerInbox } from "../../../../lib/attendance-corrections";
import { leaveKinds, readLeaveRequests } from "../../../../lib/campus-attendance";
import { getDatabase } from "../../../../lib/database";
import { readStaff, requireOrganization } from "../../../../lib/organizations";

type Notice = { key: string; title: string; detail: string; href: string; time: Date; action: boolean };

export default async function InboxPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const access = await requireOrganization(slug);
  const school = `/schools/${encodeURIComponent(slug)}`;
  const isEmployee = access.roles.includes("employee");
  const isPayrollAdmin = access.roles.includes("payroll_admin");
  const isPayrollApprover = access.roles.includes("payroll_approver");
  const [mine, team, corrections, staff, payroll] = await Promise.all([
    readLeaveRequests(access, "mine"),
    readLeaveRequests(access, "team"),
    readManagerInbox(access),
    isEmployee ? readStaff(access) : [],
    isPayrollAdmin || isPayrollApprover ? getDatabase().query<{
      period: number; version: number; state: string; starts: string; time: Date;
    }>(`
      SELECT r.period_id AS period, r.version, r.state, p.starts_on::text AS starts,
             COALESCE(r.approved_at, r.prepared_at) AS time
      FROM payroll_revisions r JOIN payroll_periods p ON (p.organization_id, p.id) = (r.organization_id, r.period_id)
      WHERE r.organization_id = $1 AND r.state IN ('pending', 'approved')
        AND p.id = (SELECT id FROM payroll_periods WHERE organization_id = $1 ORDER BY starts_on DESC LIMIT 1)
      ORDER BY time DESC LIMIT 30
    `, [access.id]).then(result => result.rows) : [],
  ]);
  const profile = staff.find(person => person.userId === access.userId);
  const decisions = profile ? await readCorrectionHistory(access, profile.employeeId) : [];
  const notices: Notice[] = [
    ...team.filter(item => item.state === "pending").map(item => ({
      key: `team-leave-${item.id}`, title: `Leave request from ${item.employeeName}`, detail: `${item.startsOn} to ${item.endsOn}`,
      href: `${school}/attendance/leave#leave-${item.id}`, time: item.createdAt, action: true,
    })),
    ...mine.flatMap(item => item.reviewedAt ? [{
      key: `leave-${item.id}`, title: `${leaveKinds[item.kind]} ${item.state}`, detail: `${item.startsOn} to ${item.endsOn}`,
      href: `${school}/attendance/leave#my-leave-${item.id}`, time: item.reviewedAt, action: false,
    }] : []),
    ...corrections.filter(item => item.state === "pending").map(item => ({
      key: `team-correction-${item.id}`, title: `Correction request from ${item.employeeName}`, detail: item.workDate,
      href: `${school}/attendance/corrections`, time: item.createdAt, action: true,
    })),
    ...decisions.flatMap(item => item.reviewedAt ? [{
      key: `correction-${item.id}`, title: item.state === "clarification" ? "Attendance correction needs clarification" : `Attendance correction ${item.state}`,
      detail: item.workDate, href: `${school}/attendance?employee=${encodeURIComponent(item.employeeId)}&month=${item.workDate.slice(0, 7)}`,
      time: item.reviewedAt, action: item.state === "clarification" && !decisions.some(other =>
        other.workDate === item.workDate && other.createdAt > item.createdAt),
    }] : []),
    ...payroll.map(item => ({
      key: `payroll-${item.period}-${item.version}`, title: item.state === "pending" ? "Payroll awaiting approval" : "Payroll approved",
      detail: `Period starting ${item.starts} · Revision ${item.version}`, href: `${school}/payroll?version=${item.version}`,
      time: item.time, action: item.state === "pending" && isPayrollApprover,
    })),
  ].sort((a, b) => b.time.getTime() - a.time.getTime());
  const timestamp = new Intl.DateTimeFormat("en-IN", { timeZone: access.timeZone, dateStyle: "medium", timeStyle: "short" });

  return <main className="workspace attendance">
    <header className="attendance-heading"><h1>Inbox</h1><p>Review assigned work and follow recent decisions.</p></header>
    {[{ title: "Needs your attention", action: true }, { title: "Recent updates", action: false }].map(section => {
      const items = notices.filter(item => item.action === section.action);
      return <section className="panel" key={section.title}>
        <h2>{section.title}</h2>
        {items.length ? <ul className="workspace-feed">{(section.action ? items : items.slice(0, 25)).map(item =>
          <li key={item.key}><div><Link href={item.href}>{item.title}</Link><p>{item.detail}</p></div>
            <time dateTime={item.time.toISOString()}>{timestamp.format(item.time)}</time></li>
        )}</ul> : <p>{section.action ? "You’re all caught up." : "No recent updates."}</p>}
      </section>;
    })}
  </main>;
}
