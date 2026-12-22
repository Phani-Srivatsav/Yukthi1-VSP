import Link from "next/link";
import { notFound } from "next/navigation";
import { financialFields, personalFields, readEmployeeRecord, workFields } from "../../../../../lib/employee-details";
import { requireOrganization } from "../../../../../lib/organizations";
import { ProfileForm } from "../profile-form";
import { InvitationForm } from "../invitation-form";

const currency = new Intl.NumberFormat("en-IN", { currency: "INR", style: "currency" });

export default async function EmployeeRecordPage({ params, searchParams }: {
  params: Promise<{ slug: string; id: string }>;
  searchParams: Promise<{ saved?: string; created?: string }>;
}) {
  const { slug, id } = await params;
  const access = await requireOrganization(slug);
  if (!/^[1-9]\d{0,9}$/.test(id) || Number(id) > 2147483647) notFound();
  const userId = Number(id);
  const [record, { saved, created }] = await Promise.all([readEmployeeRecord(access, userId), searchParams]);
  if (!record) notFound();
  const { work, privateDetails } = record;
  const school = `/schools/${encodeURIComponent(slug)}`;
  const hr = access.roles.includes("hr_admin");
  const name = [work.first_name, work.last_name].filter(Boolean).join(" ") || work.display_name;
  const attendance = work.staff_id ? `${school}/attendance?employee=${encodeURIComponent(work.staff_id)}` : null;
  return (
    <main className="workspace staff-profile">
      <header className="attendance-heading">
        <Link href={hr ? school + "/people" : school}>{hr ? `${access.name} / People records` : access.name}</Link>
        <h1>{name}</h1>
        {(work.job_title || work.employee_code) && <p>{[work.job_title, work.employee_code].filter(Boolean).join(" · ")}</p>}
      </header>
      {saved && <p className="message" role="status">Profile details saved.</p>}
      {hr && work.pending && <p className="message" role="status">
        {created === "1" ? "Employee record created. " : ""}This employee is pending activation.
      </p>}
      {hr && work.pending && <section className="panel" aria-labelledby="employee-invite">
        <h2 id="employee-invite">Account invitation</h2>
        <InvitationForm slug={slug} userId={userId} />
      </section>}
      <section className="panel" aria-labelledby="profile-heading">
        <h2 id="profile-heading">Staff details</h2>
        <dl className="profile-details">
          <div><dt>Employee ID</dt><dd>{work.employee_code ?? "—"}</dd></div>
          <div><dt>Manager</dt><dd>{work.manager_name ?? "Unassigned"}</dd></div>
          {workFields.map(field => <div key={field.name}><dt>{field.label}</dt><dd>{work[field.name] ?? "—"}</dd></div>)}
        </dl>
        {attendance && <Link className="action-link" href={attendance}>View attendance</Link>}
      </section>
      {hr && <section className="panel" aria-labelledby="edit-work-heading">
        <h2 id="edit-work-heading">Edit staff details</h2>
        <ProfileForm slug={slug} userId={userId} section="work" label="Save staff details">
          {!work.staff_id && <label>Employee ID<input name="employee_code" defaultValue={work.employee_code ?? ""} maxLength={20} /></label>}
          {workFields.map(field => <label key={field.name}>{field.label}
            <input name={field.name} type={field.type ?? "text"} defaultValue={work[field.name] ?? ""} maxLength={field.max ?? 220} />
          </label>)}
        </ProfileForm>
      </section>}
      {privateDetails && <section className="panel" aria-labelledby="private-heading">
        <h2 id="private-heading">My private details</h2>
        <ProfileForm slug={slug} userId={userId} section="personal" label="Save private details">
          {personalFields.map(field => <label key={field.name}>{field.label}
            <input name={field.name} type={field.type ?? "text"} defaultValue={privateDetails[field.name] ?? ""} maxLength={field.max ?? 220} />
          </label>)}
        </ProfileForm>
        <dl className="profile-details">
          {financialFields.map(field => <div key={field.name}><dt>{field.label}</dt><dd>{field.name === "gross_salary" && privateDetails.gross_salary
            ? currency.format(Number(privateDetails.gross_salary)) : privateDetails[field.name] ?? "—"}</dd></div>)}
        </dl>
      </section>}
      {hr && <section className="panel" aria-labelledby="edit-pay-heading">
        <h2 id="edit-pay-heading">Record payroll details</h2>
        <p>Leave a field blank to keep its saved value. These details are kept separate from attendance payroll calculations.</p>
        <ProfileForm slug={slug} userId={userId} section="financial" label="Save payroll details">
          {financialFields.map(field => <label key={field.name}>{field.label}
            <input name={field.name} autoComplete="off" maxLength={field.max} />
          </label>)}
        </ProfileForm>
      </section>}
    </main>
  );
}
