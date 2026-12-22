import type { ReactNode } from "react";
import { payslipMonth, rupees, salaryComponents, type SalaryQuery } from "../../../../lib/payslips";

export function SalaryQueryDetails({ query, timeZone, payroll, children }: {
  query: SalaryQuery;
  timeZone: string;
  payroll?: boolean;
  children?: ReactNode;
}) {
  const timestamp = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone });
  const gross = query.basePay + query.allowance;
  return (
    <article className="correction-card salary-query" id={`query-${query.id}`}>
      <header className="attendance-toolbar">
        <div>
          <h3>{payroll ? query.employeeName : salaryComponents[query.component]}</h3>
          {payroll && <p>{query.employeeId} · {payslipMonth(query.startsOn)} · {salaryComponents[query.component]}</p>}
          <p>Query #{query.id} · {timestamp.format(query.createdAt)}</p>
        </div>
        <span className={`correction-state${query.repliedAt ? " approved" : ""}`}>
          {query.repliedAt ? "Resolved" : "Awaiting payroll"}
        </span>
      </header>
      {payroll && (
        <div className="salary-query-context">
          <strong>{query.sample ? "Sample payslip" : "Payslip"}</strong>
          <dl className="salary-lines">
            <div><dt>Gross earnings</dt><dd>{rupees(gross)}</dd></div>
            <div><dt>Total deductions</dt><dd>{rupees(query.deductions)}</dd></div>
            <div><dt>Net pay</dt><dd>{rupees(gross - query.deductions)}</dd></div>
          </dl>
        </div>
      )}
      <p className="salary-query-text">{query.question}</p>
      {query.reply && query.repliedAt && (
        <div className="salary-reply">
          <strong>Reply from {query.reviewer}</strong>
          <p className="salary-query-text">{query.reply}</p>
          <p>{timestamp.format(query.repliedAt)}</p>
        </div>
      )}
      {children}
    </article>
  );
}
