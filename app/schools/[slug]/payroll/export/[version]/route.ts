import { notFound } from "next/navigation";
import { readApprovedPayroll, requirePayrollAccess } from "../../../../../../lib/payroll-review";

function csvCell(value: string) {
  const safe = /^[\s\u0000-\u001f]*[=+@-]|^[\t\r\n]/.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export async function GET(_request: Request, context: { params: Promise<{ slug: string; version: string }> }) {
  const { slug, version } = await context.params;
  const access = await requirePayrollAccess(slug);
  if (!/^[1-9]\d{0,9}$/.test(version) || Number(version) > 2147483647) notFound();
  const approved = await readApprovedPayroll(access, Number(version));
  if (!approved) notFound();

  const lines = ["employee_id,employee_name,scheduled_days,payable_days,unpaid_days,unresolved_days"];
  for (const row of approved.revision.snapshot.staff) {
    lines.push([csvCell(row.employeeId), csvCell(row.employeeName), row.scheduled, row.payable, row.unpaid, row.unresolved].join(","));
  }
  return new Response(lines.join("\r\n") + "\r\n", { headers: {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="payable-days-${approved.period.startsOn.slice(0, 7)}-v${version}.csv"`,
    "Cache-Control": "private, no-store",
  } });
}
