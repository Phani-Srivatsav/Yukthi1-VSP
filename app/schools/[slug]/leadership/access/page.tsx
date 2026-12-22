import Link from "next/link";
import { getDatabase } from "../../../../../lib/database";
import { requireOrganization } from "../../../../../lib/organizations";
import { updateLeadershipAccess } from "./actions";

export default async function LeadershipAccessPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ result?: string }>;
}) {
  const { slug } = await params;
  const access = await requireOrganization(slug, "hr_admin");
  const { result } = await searchParams;
  const { rows } = await getDatabase().query<{ id: number; name: string; hasAccess: boolean }>(`
    SELECT u.id, u.display_name AS name, bool_or(m.role = 'leadership') AS "hasAccess"
    FROM organization_memberships m JOIN app_users u ON u.id = m.user_id
    WHERE m.organization_id = $1 GROUP BY u.id ORDER BY u.display_name, u.id
  `, [access.id]);
  const eligible = rows.filter(person => !person.hasAccess);
  const assigned = rows.filter(person => person.hasAccess);
  return <main className="workspace attendance">
    <header className="attendance-heading"><Link href={`/schools/${encodeURIComponent(slug)}#school-heading`}>School settings</Link>
      <h1>Leadership access</h1><p>Grant existing school users access to the read-only school summary.</p></header>
    {result && <p className="message" role={result === "saved" ? "status" : "alert"}>
      {result === "saved" ? "Leadership access updated." : "This access change could not be applied."}
    </p>}
    {eligible.length > 0 && <section className="panel"><h2>Grant leadership access</h2>
      <form className="inline-form" action={updateLeadershipAccess.bind(null, slug)}>
        <label>School user<select name="user" required defaultValue=""><option value="" disabled>Choose a user</option>
          {eligible.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
        </select></label><button name="mode" value="grant">Grant access</button>
      </form>
    </section>}
    <section className="panel"><h2>Users with leadership access</h2>
      {assigned.length ? <ul className="workspace-feed">{assigned.map(person => <li key={person.id}>
        <strong>{person.name}</strong><form action={updateLeadershipAccess.bind(null, slug)}>
          <input type="hidden" name="user" value={person.id} />
          <button className="secondary" name="mode" value="remove" aria-label={`Remove access for ${person.name}`}>Remove access</button>
        </form></li>)}</ul> : <p>No leadership access assigned.</p>}
    </section>
  </main>;
}
