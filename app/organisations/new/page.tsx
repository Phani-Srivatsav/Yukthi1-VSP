import Link from "next/link";
import { requireSchoolSetupOperator } from "../../../lib/school-registration";
import { SchoolRegistrationForm } from "./school-registration-form";

export default async function RegisterSchoolPage() {
  await requireSchoolSetupOperator();

  return (
    <main className="school-registration">
      <header className="attendance-heading">
        <Link href="/">Your schools</Link>
        <h1>Register a school</h1>
        <p>Set up a new school workspace and its first HR administrator.</p>
      </header>
      <SchoolRegistrationForm />
    </main>
  );
}
