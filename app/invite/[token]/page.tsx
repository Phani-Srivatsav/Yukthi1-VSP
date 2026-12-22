import Link from "next/link";
import { readEmployeeInvitation } from "../../../lib/employee-invitations";
import { ActivationForm } from "./form";

export const metadata = { referrer: "no-referrer" as const, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function InvitationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const invitation = await readEmployeeInvitation(token);
  return <main>
    <header className="attendance-heading">
      <Link className="project wordmark" href="/">YuktiOne</Link>
      <h1>{invitation ? "Activate your account" : "Invitation unavailable"}</h1>
      {invitation && <p>{invitation.name} · {invitation.school}</p>}
    </header>
    <section className="panel" aria-label="Employee account">
      {invitation ? <ActivationForm token={token} /> : <p>Ask your school’s HR team for a new invitation link.</p>}
    </section>
  </main>;
}
