import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOrganization } from "../../../../../lib/organizations";
import { payslipMonth, readEmployeePayslips, readSalaryQueries, rupees, salaryComponents } from "../../../../../lib/payslips";
import { sendSalaryQuery } from "../actions";
import { SalaryQueryDetails } from "../query-details";
import { SalaryQueryForm } from "../query-form";

const formatDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" });

export default async function PayslipPage({ params, searchParams }: {
  params: Promise<{ slug: string; id: string }>;
  searchParams: Promise<{ result?: string }>;
}) {
  const { slug, id } = await params;
  const access = await requireOrganization(slug, "employee");
  if (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2147483647) notFound();
  const [payslip] = await readEmployeePayslips(access, Number(id));
  if (!payslip) notFound();

  const [{ result }, queries] = await Promise.all([searchParams, readSalaryQueries(access, payslip.id)]);
  const school = `/schools/${encodeURIComponent(slug)}`;
  const gross = payslip.basePay + payslip.allowance;
  const openComponents = new Set(queries.filter(query => !query.repliedAt).map(query => query.component));
  const options = Object.entries(salaryComponents).filter(([component]) => !openComponents.has(component as keyof typeof salaryComponents));

  return (
    <main className="workspace attendance">
      <header className="attendance-heading">
        <Link href={school + "/payslips"}>My payslips</Link>
        <h1>{payslipMonth(payslip.startsOn)} payslip</h1>
        <p>{access.name} · {access.displayName} · {payslip.employeeId}</p>
      </header>
      {payslip.sample && <p className="message salary-sample"><strong>Sample payslip.</strong> These amounts are fictional. No salary payment is confirmed here.</p>}
      <section className="panel" aria-labelledby="summary-heading">
        <h2 id="summary-heading">Pay summary</h2>
        <p>{formatDate.format(new Date(payslip.startsOn + "T00:00:00Z"))} – {formatDate.format(new Date(payslip.endsOn + "T00:00:00Z"))}</p>
        <dl className="attendance-counts salary-totals">
          <div><dt>Gross earnings</dt><dd>{rupees(gross)}</dd></div>
          <div><dt>Total deductions</dt><dd>{rupees(payslip.deductions)}</dd></div>
          <div><dt>Net pay</dt><dd>{rupees(gross - payslip.deductions)}</dd></div>
        </dl>
        <div className="correction-comparison">
          <div className="punch-summary">
            <h3>Earnings</h3>
            <dl className="salary-lines"><div><dt>Base pay</dt><dd>{rupees(payslip.basePay)}</dd></div><div><dt>Allowance</dt><dd>{rupees(payslip.allowance)}</dd></div></dl>
          </div>
          <div className="punch-summary">
            <h3>Deductions</h3>
            <dl className="salary-lines"><div><dt>Total deductions</dt><dd>{rupees(payslip.deductions)}</dd></div></dl>
          </div>
        </div>
      </section>
      <section className="panel" aria-labelledby="ask-heading">
        <h2 id="ask-heading">Ask payroll about this payslip</h2>
        {options.length ? <SalaryQueryForm key={queries[0]?.id ?? 0} action={sendSalaryQuery.bind(null, slug, payslip.id)} options={options} />
          : <p>You have an open query for every payslip item. Track replies below.</p>}
      </section>
      <section className="correction-section" id="salary-queries" aria-labelledby="queries-heading">
        <h2 id="queries-heading">My salary queries</h2>
        {result === "sent" && <p className="message" role="status">Your query was sent to payroll.</p>}
        {queries.length ? queries.map(query => <SalaryQueryDetails key={query.id} query={query} timeZone={access.timeZone} />)
          : <p>No queries for this payslip yet.</p>}
      </section>
    </main>
  );
}
