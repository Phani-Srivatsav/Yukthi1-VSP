import Link from "next/link";
import { redirect } from "next/navigation";
import { getSetupStatus } from "../lib/database";
import { isAuthConfigured } from "../lib/auth";
import { readOrganizations, readSession } from "../lib/organizations";
import { canRegisterSchool } from "../lib/school-registration";
import { SignOutButton } from "./sign-in/session-controls";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await readSession();
  if (session) {
    const schools = await readOrganizations();
    const canRegister = canRegisterSchool(session);
    if (schools.length === 1) redirect(`/schools/${encodeURIComponent(schools[0].slug)}`);

    return (
      <main>
        <header className="workspace-header">
          <div><p className="project wordmark">YuktiOne</p><h1>Your schools</h1></div>
          <SignOutButton />
        </header>
        <section className="panel" aria-label="Schools">
          {schools.length ? <ul>{schools.map((school) => (
            <li key={school.id}><Link href={`/schools/${encodeURIComponent(school.slug)}`}>{school.name}</Link></li>
          ))}</ul> : !canRegister && <p>Your account has no school access. Contact your administrator.</p>}
          {canRegister && <Link className="action-link" href="/organisations/new">Register a school</Link>}
        </section>
      </main>
    );
  }

  if (process.env.YUKTIONE_CUSTOMER_HOSTED === "1") redirect("/sign-in");

  const setup = await getSetupStatus();
  return (
    <main>
      <header><p className="project wordmark">YuktiOne</p><h1>Local workspace</h1></header>
      <section className="panel" aria-labelledby="setup-heading">
        <h2 id="setup-heading">Setup status</h2>
        <p>{setup.message}</p>
        {isAuthConfigured() && <p><Link className="action-link" href="/sign-in">Sign in</Link></p>}
      </section>
    </main>
  );
}
