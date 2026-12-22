import Link from "next/link";
import { requireOrganization } from "../../../../../lib/organizations";
import { readSalaryQueries } from "../../../../../lib/payslips";
import { replyToSalaryQuery } from "../../payslips/actions";
import { SalaryQueryDetails } from "../../payslips/query-details";
import { SalaryQueryForm } from "../../payslips/query-form";

export default async function PayrollQueriesPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ result?: string }>;
}) {
  const { slug } = await params;
  const access = await requireOrganization(slug, "payroll_admin");
  const [queries, { result }] = await Promise.all([readSalaryQueries(access), searchParams]);
  const open = queries.filter(query => !query.repliedAt);
  const resolved = queries.filter(query => query.repliedAt);

  return (
    <main className="workspace attendance">
      <header className="attendance-heading">
        <Link href={`/schools/${encodeURIComponent(slug)}/payroll`}>{access.name} / Payroll review</Link>
        <h1>Salary queries</h1>
        <p>{access.displayName} · Payroll administrator</p>
      </header>
      {result === "resolved" && <p className="message" role="status">Reply sent and query resolved.</p>}
      <section className="correction-section" aria-labelledby="open-queries-heading">
        <h2 id="open-queries-heading">Awaiting reply</h2>
        {open.length ? open.map(query => <SalaryQueryDetails key={query.id} query={query} timeZone={access.timeZone} payroll>
          <SalaryQueryForm action={replyToSalaryQuery.bind(null, slug, query.id)} />
        </SalaryQueryDetails>) : <p>No salary queries are awaiting a reply.</p>}
      </section>
      {resolved.length > 0 && <section className="correction-section" aria-labelledby="resolved-queries-heading">
        <h2 id="resolved-queries-heading">Resolved queries</h2>
        {resolved.map(query => <SalaryQueryDetails key={query.id} query={query} timeZone={access.timeZone} payroll />)}
      </section>}
    </main>
  );
}
