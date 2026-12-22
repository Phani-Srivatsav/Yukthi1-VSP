import { requireOrganization } from "../../../../../../lib/organizations";
import { employeeCsvHeaders } from "../../../../../../lib/employee-import";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await requireOrganization(slug, "hr_admin");
  return new Response(employeeCsvHeaders.join(",") + "\r\n", { headers: {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": 'attachment; filename="employee-import-template.csv"',
    "Cache-Control": "private, no-store",
  } });
}
