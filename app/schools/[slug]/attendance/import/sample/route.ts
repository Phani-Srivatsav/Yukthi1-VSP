import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { requireOrganization } from "../../../../../../lib/organizations";

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  await requireOrganization(slug, "hr_admin");
  const csv = await readFile(join(process.cwd(), "fixtures", "school-demo", "attendance_2026-11.csv"), "utf8");
  return new Response(csv, { headers: {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": 'attachment; filename="attendance_2026-11.csv"',
    "Cache-Control": "private, no-store",
  } });
}
