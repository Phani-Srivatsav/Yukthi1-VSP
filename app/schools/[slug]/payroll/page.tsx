import Link from "next/link";
import { notFound } from "next/navigation";
import { readPayrollRevision, readPayrollWorkspace, requirePayrollAccess } from "../../../../lib/payroll-review";
import { lockPayroll, sendForApproval } from "./actions";

const labels = { pending: "Awaiting approval", approved: "Approved and locked", superseded: "Replaced" } as const;
const results = {
  prepared: "Summary sent for approval.",
  approved: "Summary approved and locked. The CSV is ready to download.",
  unresolved: "Resolve the attendance exceptions before sending a summary.",
  "before-cutoff": "The attendance cutoff has not passed.",
  "separate-reviewer": "A different payroll approver must review this summary.",
  stale: "Attendance changed. Payroll needs to review and send a fresh summary.",
  unchanged: "This attendance already has an approved summary.",
  unavailable: "No payroll period is available for this school.",
} as const;

const dates = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" });
function displayDate(value: string) {
  return dates.format(new Date(value + "T00:00:00Z"));
}

export default async function PayrollPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ version?: string | string[]; result?: string }>;
}) {
  const { slug } = await params;
  const access = await requirePayrollAccess(slug);
  const { version, result } = await searchParams;
  if (version !== undefined && (typeof version !== "string" || !/^[1-9]\d{0,9}$/.test(version) || Number(version) > 2147483647)) notFound();

  const workspace = await readPayrollWorkspace(access);
  const canPrepare = access.roles.includes("payroll_admin");
  const canApprove = access.roles.includes("payroll_approver");
  const school = `/schools/${encodeURIComponent(slug)}`;
  const path = school + "/payroll";
  const heading = canPrepare ? "Payroll review" : "Payroll approvals";

  if (!workspace) {
    return <main className="workspace attendance">
      <header className="attendance-heading"><Link href={school}>{access.name}</Link><h1>{heading}</h1></header>
      <section className="panel"><p>No payroll period has been set up for this school.</p></section>
    </main>;
  }

  const { period, current, history } = workspace;
  const latest = history[0];
  const latestApproved = history.find((item) => item.state === "approved");
  const showDraft = canPrepare && (!latest || latest.hash !== current.hash);
  const selected = version ?? (showDraft ? undefined : latest?.version);
  const revision = selected ? await readPayrollRevision(access, period.id, Number(selected)) : undefined;
  if (selected && !revision) notFound();
  const snapshot = revision?.snapshot ?? current.snapshot;
  const stale = Boolean(revision && revision.hash !== current.hash);
  const afterCutoff = Date.now() >= period.cutoffAt.getTime();
  const totals = snapshot.staff.reduce((sum, row) => ({
    scheduled: sum.scheduled + row.scheduled,
    payable: sum.payable + row.payable,
    unpaid: sum.unpaid + row.unpaid,
    unresolved: sum.unresolved + row.unresolved,
  }), { scheduled: 0, payable: 0, unpaid: 0, unresolved: 0 });
  const exceptions = snapshot.days.filter((day) => day.exception);
  const corrections = snapshot.days.filter((day) => day.correctionId);
  const time = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: access.timeZone });
  const message = result && Object.hasOwn(results, result) ? results[result as keyof typeof results] : null;

  return (
    <main className="workspace attendance">
      <header className="attendance-heading attendance-toolbar">
        <div>
          <Link href={school}>{access.name}</Link>
          <h1>{heading}</h1>
          <p>{access.displayName} · {canPrepare ? "Payroll administrator" : "Payroll approver"}</p>
        </div>
        <div className="attendance-actions">
          {canPrepare && <Link href={path + "/queries"}>Salary queries</Link>}
          {revision?.state === "approved" && <a className="action-link" href={`${path}/export/${revision.version}`} download>Download approved CSV</a>}
        </div>
      </header>

      {message && <p className="message" role={result === "prepared" || result === "approved" ? "status" : "alert"}>{message}</p>}

      <section className="panel payroll-summary" aria-labelledby="pay-period-heading">
        <div className="attendance-toolbar">
          <div>
            <h2 id="pay-period-heading">{displayDate(period.startsOn)} – {displayDate(period.endsOn)}</h2>
            <p>Attendance cutoff {time.format(period.cutoffAt)} · {access.timeZone}</p>
          </div>
          <span className={`correction-state ${revision?.state ?? ""}`}>
            {revision ? `${labels[revision.state]} · v${revision.version}` : "Draft"}
          </span>
        </div>

        <dl className="attendance-counts payroll-counts">
          <div><dt>Scheduled days</dt><dd>{totals.scheduled}</dd></div>
          <div><dt>Payable days</dt><dd>{totals.payable}</dd></div>
          <div><dt>Unpaid days</dt><dd>{totals.unpaid}</dd></div>
          <div><dt>Unresolved days</dt><dd>{totals.unresolved}</dd></div>
        </dl>

        {snapshot.staff.length ? (
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Payable days by employee">
            <table className="attendance-table">
              <thead><tr><th scope="col">Employee</th><th scope="col">Scheduled</th><th scope="col">Payable</th><th scope="col">Unpaid</th><th scope="col">Unresolved</th></tr></thead>
              <tbody>{snapshot.staff.map((row) => <tr key={row.employeeId}>
                <th scope="row">{row.employeeName} <span className="staff-code">{row.employeeId}</span></th>
                <td>{row.scheduled}</td><td>{row.payable}</td><td>{row.unpaid}</td><td>{row.unresolved}</td>
              </tr>)}</tbody>
            </table>
          </div>
        ) : <p>Add staff and import attendance before preparing a summary.</p>}

        <div className="payroll-actions">
          {revision?.state === "pending" && stale && <p className="message" role="status">Attendance changed after submission. Payroll needs to send a fresh summary.</p>}
          {!revision && canPrepare && latestApproved && <p>Version {latestApproved.version} stays locked. Send the revised attendance for a new approval.</p>}
          {!revision && !canPrepare && <p>Payroll has not sent a summary for approval yet.</p>}
          {!revision && canPrepare && current.ready && afterCutoff && (
            <form action={sendForApproval.bind(null, slug, current.hash)}><button>Send for approval</button></form>
          )}
          {!revision && canPrepare && !current.ready && totals.scheduled > 0 && <p>Resolve the items below before sending for approval.</p>}
          {!revision && canPrepare && !afterCutoff && current.ready && <p>You can send this summary after the attendance cutoff.</p>}
          {revision?.state === "pending" && canApprove && !stale && afterCutoff && revision.preparedBy !== access.userId && (
            <form action={lockPayroll.bind(null, slug, revision.version)}><button>Approve and lock</button></form>
          )}
          {revision?.state === "pending" && canApprove && revision.preparedBy === access.userId && <p>A different payroll approver must review this summary.</p>}
          {version && <p><Link href={path}>Back to current period</Link></p>}
        </div>
      </section>

      <section className="panel" aria-labelledby="exceptions-heading">
        <h2 id="exceptions-heading">Attendance exceptions</h2>
        {exceptions.length ? <ul className="payroll-list">{exceptions.map((day) => (
          <li key={day.employeeId + day.workDate}>
            <div><strong>{day.exception}</strong><span>{day.employeeName} · {displayDate(day.workDate)}</span></div>
            {canPrepare && <Link href={day.sourceLine
              ? `${school}/attendance/${encodeURIComponent(day.employeeId)}/${day.workDate}`
              : `${school}/attendance?employee=${encodeURIComponent(day.employeeId)}&month=${day.workDate.slice(0, 7)}`}>View attendance</Link>}
          </li>
        ))}</ul> : <p>No unresolved attendance in this summary.</p>}
      </section>

      {corrections.length > 0 && <section className="panel" aria-labelledby="changes-heading">
        <h2 id="changes-heading">Corrections applied</h2>
        <ul className="payroll-list">{corrections.map((day) => (
          <li key={day.employeeId + day.workDate}>
            <div><strong>{day.employeeName} · {displayDate(day.workDate)}</strong>
              <span>{day.outcome === "unpaid" ? "Absent" : [day.checkIn, day.checkOut].filter(Boolean).join("–")}{day.isLateCorrection ? " · Approved after cutoff" : ""}</span>
            </div>
            {canPrepare && <Link href={`${school}/attendance/${encodeURIComponent(day.employeeId)}/${day.workDate}`}>View record</Link>}
          </li>
        ))}</ul>
      </section>}

      {history.length > 0 && <section className="panel" aria-labelledby="versions-heading">
        <h2 id="versions-heading">Version history</h2>
        <ul className="payroll-list">{history.map((item) => (
          <li key={item.version}>
            <div><strong>Version {item.version} · {labels[item.state]}</strong>
              <span>Prepared by {item.preparer} · {time.format(item.preparedAt)}</span>
              {item.approvedAt && <span>Approved by {item.approver} · {time.format(item.approvedAt)}</span>}
            </div>
            <div className="attendance-actions">
              <Link href={path + "?version=" + item.version}>View version {item.version}</Link>
              {item.state === "approved" && <a href={path + "/export/" + item.version} download>Download v{item.version} CSV</a>}
            </div>
          </li>
        ))}</ul>
      </section>}
    </main>
  );
}
