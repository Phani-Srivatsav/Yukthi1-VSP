import Link from "next/link";
import { readManagers, readSession, readStaff, requireOrganization } from "../../../lib/organizations";
import { countPendingCorrections } from "../../../lib/attendance-corrections";
import { canRegisterSchool } from "../../../lib/school-registration";
import { updateManager, updateSchool } from "./actions";
import { WorkspaceIcon } from "./workspace-icons";

export default async function SchoolPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ result?: string }>;
}) {
  const { slug } = await params;
  const access = await requireOrganization(slug);
  const { result } = await searchParams;
  const isHr = access.roles.includes("hr_admin");
  const isPayroll = access.roles.includes("payroll_admin");
  const canViewPayroll = isPayroll || access.roles.includes("payroll_approver");
  const canViewStaff = isHr || isPayroll || access.roles.includes("manager") || access.roles.includes("employee");
  const isManager = access.roles.includes("manager");
  const [staff, managers, pendingCorrections] = await Promise.all([
    canViewStaff ? readStaff(access) : [],
    isHr ? readManagers(access.id) : [],
    isManager ? countPendingCorrections(access) : 0,
  ]);

  const staffHeading = isHr || isPayroll ? "Staff directory" : access.roles.includes("manager") ? "My team" : "My profile";
  const school = `/schools/${encodeURIComponent(slug)}`;
  const attendancePath = school + "/attendance";
  const canRegister = canRegisterSchool(await readSession());

  return (
    <main className="workspace school-overview">
      <header className={canRegister ? "attendance-heading attendance-toolbar" : "attendance-heading"}>
        <div><h1>{access.name}</h1><p>{access.displayName}</p></div>
        {canRegister && <Link className="action-link" href="/organisations/new">Register a school</Link>}
      </header>

      {result === "saved" && <p className="message" role="status">Changes saved.</p>}
      {result === "invalid" && <p className="message" role="alert">Check the values and try again.</p>}

      <div className={canViewStaff ? "overview-grid" : "overview-grid overview-grid-single"}>
        <div className="overview-actions">
          {access.roles.includes("leadership") && <section className="panel attendance-entry">
            <div><h2>Leadership overview</h2><p>Review school-wide staffing, attendance, leave, and payroll progress.</p></div>
            <Link className="action-link" href={school + "/leadership"}>Open leadership overview</Link>
          </section>}
          {canViewPayroll && (
            <section className="panel attendance-entry" aria-labelledby="payroll-entry-heading">
              <div>
                <h2 id="payroll-entry-heading"><WorkspaceIcon name="payslip" />{isPayroll ? "Payroll review" : "Payroll approvals"}</h2>
                <p>{isPayroll ? "Check payable days and send the period summary for approval." : "Review the submitted summary and lock the approved version."}</p>
              </div>
              <div className="attendance-actions">
                <Link className="action-link" href={`/schools/${encodeURIComponent(slug)}/payroll`}>
                  {isPayroll ? "Open payroll review" : "Open payroll approvals"}
                </Link>
                {isPayroll && <Link href={`/schools/${encodeURIComponent(slug)}/payroll/queries`}>Salary queries</Link>}
              </div>
            </section>
          )}

          {canViewStaff && (
            <section className="panel attendance-entry" aria-labelledby="attendance-entry-heading">
              <div>
                <h2 id="attendance-entry-heading"><WorkspaceIcon name="calendar" />Attendance</h2>
                <p>{isHr ? "Import the school’s attendance file and review recorded days." : isPayroll
                  ? "Review the attendance recorded for school staff." : isManager
                    ? `${pendingCorrections} correction ${pendingCorrections === 1 ? "request" : "requests"} awaiting your review.` : "Check your recorded workdays and punches."}</p>
              </div>
              <div className="attendance-actions">
                {isHr && <Link className="action-link" href={attendancePath + "/overview"}>Attendance overview</Link>}
                {isManager && <Link className="action-link" href={attendancePath + "/corrections"}>Correction requests</Link>}
                <Link className={isHr || isManager ? undefined : "action-link"} href={attendancePath}>
                  {isHr || isPayroll ? "View staff attendance" : access.roles.includes("manager") ? "View team attendance" : "View my attendance"}
                </Link>
              </div>
            </section>
          )}

          {access.roles.includes("employee") && (
            <section className="panel attendance-entry" aria-labelledby="payslips-entry-heading">
              <div>
                <h2 id="payslips-entry-heading"><WorkspaceIcon name="payslip" />Payslips</h2>
                <p>Review your pay breakdown and ask payroll about an amount.</p>
              </div>
              <Link className="action-link" href={`/schools/${encodeURIComponent(slug)}/payslips`}>View my payslips</Link>
            </section>
          )}

          {isHr && (
            <section className="panel overview-settings" aria-labelledby="school-heading">
              <h2 id="school-heading">School settings</h2>
              <form className="settings-form" action={updateSchool.bind(null, slug)}>
                <label>School name<input name="name" defaultValue={access.name} required maxLength={100} /></label>
                <label>Time zone<input name="timeZone" defaultValue={access.timeZone} required maxLength={80} /></label>
                <button>Save settings</button>
              </form>
              <div className="attendance-actions">
                <Link href={attendancePath + "/settings"}>Attendance settings</Link>
                <Link href={school + "/leadership/access"}>Leadership access</Link>
              </div>
            </section>
          )}
        </div>

        {canViewStaff && (
          <section className="panel overview-staff" aria-labelledby="staff-heading">
            <h2 id="staff-heading">{staffHeading}</h2>
            {staff.length ? (
              <ul className="staff-list">
                {staff.map((person) => (
                  <li key={person.employeeId}>
                    <div>
                      <Link href={`/schools/${encodeURIComponent(slug)}/staff/${encodeURIComponent(person.employeeId)}`}>{person.name}</Link>
                      <p>{person.jobTitle} · {person.employeeId}</p>
                      <p>Manager: {person.managerName ?? "Unassigned"}</p>
                    </div>
                    {isHr && managers.length > 0 && (
                      <form className="inline-form" action={updateManager.bind(null, slug, person.employeeId)}>
                        <label>Manager for {person.name}
                          <select name="managerId" defaultValue={person.managerId ?? ""} required>
                            <option value="" disabled>Select a manager</option>
                            {managers.map((manager) => <option key={manager.id} value={manager.id}>{manager.name}</option>)}
                          </select>
                        </label>
                        <button className="secondary">Save</button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            ) : <p>No staff records are assigned to this view yet.</p>}
          </section>
        )}
      </div>

    </main>
  );
}
