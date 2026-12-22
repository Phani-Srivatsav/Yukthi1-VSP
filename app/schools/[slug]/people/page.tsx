import Link from "next/link";
import { readPeopleDirectory } from "../../../../lib/employee-details";
import { requireOrganization } from "../../../../lib/organizations";

export default async function PeoplePage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { slug } = await params;
  const access = await requireOrganization(slug, "hr_admin");
  const { q } = await searchParams;
  const search = typeof q === "string" ? q.trim().slice(0, 100) : "";
  const people = await readPeopleDirectory(access, search);
  const school = `/schools/${encodeURIComponent(slug)}`;
  return <main className="workspace">
    <header className="attendance-heading attendance-toolbar">
      <div><Link href={school}>{access.name}</Link><h1>People records</h1></div>
      <div className="attendance-actions">
        <Link href={school + "/people/import"}>Import employees</Link>
        <Link className="action-link" href={school + "/people/new"}>Add employee</Link>
      </div>
    </header>
    <section className="panel" aria-label="People directory">
      <form className="inline-form" action={school + "/people"}>
        <label>Search people<input type="search" name="q" defaultValue={search} maxLength={100} placeholder="Name, employee ID, or department" /></label>
        <button className="secondary">Search</button>
      </form>
      {search && <p><Link href={school + "/people"}>Clear search</Link></p>}
      {!people.length && <p>{search ? "No people match your search." : "No people records yet."}</p>}
      <ul className="payroll-list">{people.map(person => <li key={person.id}>
        <div><Link href={`${school}/people/${person.id}`}>{person.name}</Link><span>{[person.code, person.title, person.department].filter(Boolean).join(" · ")}</span></div>
        {person.pending && <span>Pending activation</span>}
      </li>)}</ul>
    </section>
  </main>;
}
