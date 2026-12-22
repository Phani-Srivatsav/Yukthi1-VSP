import Link from "next/link";
import { redirect } from "next/navigation";
import { isAuthConfigured } from "../../lib/auth";
import { readSession } from "../../lib/organizations";
import { SignInForm } from "./session-controls";

export const dynamic = "force-dynamic";

export default async function SignInPage() {
  if (await readSession()) redirect("/");

  return (
    <main className="sign-in">
      <header className="sign-in-intro">
        <Link className="project wordmark" href="/">YuktiOne</Link>
        <p>Attendance and payroll review for schools.</p>
      </header>
      <section className="sign-in-form" aria-label="Sign-in form">
        <h1>Sign in</h1>
        {isAuthConfigured() ? <SignInForm /> : (
          <p>Sign-in needs local configuration. See the <Link href="/">setup status</Link>.</p>
        )}
      </section>
    </main>
  );
}
