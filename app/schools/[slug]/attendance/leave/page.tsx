import Link from "next/link";
import { notFound } from "next/navigation";
import { leaveKinds, leaveStates, readLeaveBalances, readLeaveRequests, schoolDate, type LeaveRequest } from "../../../../../lib/campus-attendance";
import { readStaff, requireOrganization } from "../../../../../lib/organizations";
import { LeaveRequestForm, LeaveReviewForm } from "./forms";
import { withdrawLeave } from "./actions";

const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" });

function LeaveCard({ item, slug, review, timeZone }: {
  item: LeaveRequest;
  slug: string;
  review: boolean;
  timeZone: string;
}) {
  const label = date.formatRange(new Date(item.startsOn + "T00:00:00Z"), new Date(item.endsOn + "T00:00:00Z"));
  const timestamp = new Intl.DateTimeFormat("en-IN", { timeZone, dateStyle: "medium", timeStyle: "short" });
  const calendar = `/schools/${encodeURIComponent(slug)}/attendance?employee=${encodeURIComponent(item.employeeId)}&month=${item.startsOn.slice(0, 7)}`;
  return (
    <article className="correction-card" id={`${review ? "leave" : "my-leave"}-${item.id}`}>
      <header className="attendance-toolbar">
        <div>
          <h3>{review ? item.employeeName : leaveKinds[item.kind]}</h3>
          <p>{review ? `${leaveKinds[item.kind]} · ` : ""}{label}</p>
        </div>
        <span className={`correction-state ${item.state}`}>{leaveStates[item.state]}</span>
      </header>
      <dl className="correction-notes">
        {item.reason && <><dt>Request note</dt><dd>{item.reason}</dd></>}
        <dt>Submitted</dt><dd>{timestamp.format(item.createdAt)}</dd>
        {item.reviewedAt && <><dt>Reviewed by</dt><dd>{item.reviewer} · {timestamp.format(item.reviewedAt)}</dd></>}
        {item.reviewNote && <><dt>Manager note</dt><dd>{item.reviewNote}</dd></>}
      </dl>
      <div className="attendance-actions">
        {(item.state === "approved" || item.state === "pending") && <Link href={calendar}>View on attendance calendar</Link>}
        {!review && item.state === "pending" && <form action={withdrawLeave.bind(null, slug, item.id)}>
          <button className="secondary">Withdraw request</button>
        </form>}
      </div>
      {review && item.state === "pending" && <LeaveReviewForm slug={slug} id={item.id} />}
    </article>
  );
}

export default async function LeavePage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ result?: string; year?: string }>;
}) {
  const { slug } = await params;
  const access = await requireOrganization(slug);
  const employee = access.roles.includes("employee");
  const manager = access.roles.includes("manager");
  if (!employee && !manager) notFound();
  const { result, year } = await searchParams;
  const balanceYear = typeof year === "string" && /^[1-9]\d{3}$/.test(year) ? Number(year) : Number(schoolDate(access.timeZone).slice(0, 4));
  const [mine, team, staff, balances] = await Promise.all([
    readLeaveRequests(access, "mine"), readLeaveRequests(access, "team"), employee ? readStaff(access) : [], readLeaveBalances(access, balanceYear),
  ]);
  const profile = staff.find(person => person.userId === access.userId);
  const pending = team.filter(request => request.state === "pending");
  const reviewed = team.filter(request => request.state !== "pending");
  const attendance = `/schools/${encodeURIComponent(slug)}/attendance`;

  return (
    <main className="workspace attendance">
      <header className="attendance-heading">
        <Link href={attendance}>{access.name} / Attendance</Link>
        <h1>Leave requests</h1>
        <p>{manager ? "Review requests from the staff assigned to you." : "Send a request to your manager and track the decision."}</p>
        {manager && <Link className="action-link" href={attendance + "/leave/team"}>Team leave calendar</Link>}
      </header>
      {result === "sent" && <p className="message" role="status">Leave request sent to your manager.</p>}
      {result === "reviewed" && <p className="message" role="status">Leave decision recorded.</p>}
      {result === "withdrawn" && <p className="message" role="status">Leave request withdrawn.</p>}
      {result === "unavailable" && <p className="message" role="alert">This request is no longer pending.</p>}
      {employee && <>
        {balances.length > 0 && <section className="panel">
          <div className="attendance-toolbar"><h2>Leave balance</h2>
            <form className="inline-form"><label>Year<input name="year" type="number" min={1000} max={9999} defaultValue={balanceYear} required /></label>
              <button className="secondary">View year</button>
            </form>
          </div>
          <p>Balances count scheduled workdays and exclude school holidays.</p>
          <div className="leave-balance-grid">{balances.map(item => <div key={item.kind}>
            <h3>{leaveKinds[item.kind]}</h3>
            <strong>{item.allowance === null ? "No set allowance" : `${Math.max(0, item.allowance - item.approved - item.pending)} available`}</strong>
            <p>{item.approved} approved · {item.pending} pending{item.allowance !== null && ` · ${item.allowance} annual allowance`}</p>
          </div>)}</div>
        </section>}
        <section className="panel" aria-labelledby="request-leave-heading">
          <h2 id="request-leave-heading">Request leave</h2>
          {profile?.managerId ? <>
            <p>Choose the first and last dates of your leave. Your manager reviews the full date range.</p>
            <LeaveRequestForm key={mine[0]?.id ?? 0} slug={slug} kinds={Object.entries(leaveKinds)} />
          </> : <p>Ask HR to assign your manager before requesting leave.</p>}
        </section>
        <section className="correction-section" aria-labelledby="my-leave-heading">
          <h2 id="my-leave-heading">My leave requests</h2>
          {mine.length ? mine.map(item => <LeaveCard key={item.id} item={item} slug={slug} review={false} timeZone={access.timeZone} />)
            : <p>You haven’t requested leave yet.</p>}
        </section>
      </>}
      {manager && <>
        <section className="correction-section" aria-labelledby="pending-leave-heading">
          <h2 id="pending-leave-heading">Awaiting your review</h2>
          {pending.length ? pending.map(item => <LeaveCard key={item.id} item={item} slug={slug} review timeZone={access.timeZone} />)
            : <p>No leave requests are awaiting your review.</p>}
        </section>
        {reviewed.length > 0 && <section className="correction-section" aria-labelledby="reviewed-leave-heading">
          <h2 id="reviewed-leave-heading">Decision history</h2>
          {reviewed.map(item => <LeaveCard key={item.id} item={item} slug={slug} review timeZone={access.timeZone} />)}
        </section>}
      </>}
    </main>
  );
}
