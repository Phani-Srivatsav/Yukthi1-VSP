import Link from "next/link";
import { requireOrganization } from "../../../../lib/organizations";
import { payslipMonth, readEmployeePayslips, rupees } from "../../../../lib/payslips";

export default async function PayslipsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const access = await requireOrganization(slug, "employee");
  const payslips = await readEmployeePayslips(access);
  const school = `/schools/${encodeURIComponent(slug)}`;

  return (
    <main className="workspace attendance">
      <header className="attendance-heading">
        <Link href={school}>{access.name}</Link>
        <h1>My payslips</h1>
        <p>{access.displayName} · Employee</p>
      </header>
      <section className="panel" aria-labelledby="periods-heading">
        <h2 id="periods-heading">Pay periods</h2>
        {payslips.length ? <ul className="payroll-list">
          {payslips.map(payslip => <li key={payslip.id}>
            <div>
              <Link href={`${school}/payslips/${payslip.id}`}>{payslipMonth(payslip.startsOn)}</Link>
              {payslip.sample && <span>Sample payslip</span>}
            </div>
            <strong>Net pay {rupees(payslip.basePay + payslip.allowance - payslip.deductions)}</strong>
          </li>)}
        </ul> : <p>No payslips are available for your account yet.</p>}
      </section>
    </main>
  );
}
