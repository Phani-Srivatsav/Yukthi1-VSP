import Link from "next/link";
import { requireOrganization } from "../../../../../lib/organizations";
import { EmployeeImportForm } from "./form";

export default async function EmployeeImportPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await requireOrganization(slug, "hr_admin");
  const path = `/schools/${encodeURIComponent(slug)}/people`;
  return <main className="workspace attendance">
    <header className="attendance-heading attendance-toolbar">
      <div><Link href={path}>People records</Link><h1>Import employees</h1><p>Preview up to 100 employee records before saving them.</p></div>
      <Link href={path + "/import/template"}>Download CSV template</Link>
    </header>
    <section className="panel employee-entry" aria-label="Employee CSV">
      <EmployeeImportForm slug={slug} />
    </section>
  </main>;
}
