import Link from "next/link";
import { readManagers, requireOrganization } from "../../../../../lib/organizations";
import { EmployeeForm } from "./form";

export default async function AddEmployeePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const access = await requireOrganization(slug, "hr_admin");
  const managers = await readManagers(access.id);
  return <main className="workspace attendance">
    <header className="attendance-heading">
      <Link href={`/schools/${encodeURIComponent(slug)}/people`}>People records</Link>
      <h1>Add employee</h1>
      <p>Create a work profile for {access.name}.</p>
    </header>
    <section className="panel employee-entry" aria-label="Employee details">
      <EmployeeForm slug={slug} managers={managers} />
    </section>
  </main>;
}
