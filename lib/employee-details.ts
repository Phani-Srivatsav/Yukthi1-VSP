import "server-only";
import { getDatabase } from "./database";
import type { OrganizationAccess } from "./organizations";

type Field = { name: string; label: string; type?: "date" | "email" | "url"; max?: number };

export const workFields: Field[] = [
  { name: "first_name", label: "First name", max: 100 }, { name: "last_name", label: "Last name", max: 100 },
  { name: "job_title", label: "Job title", max: 100 }, { name: "department", label: "Department", max: 100 },
  { name: "date_of_joining", label: "Date of joining", type: "date" }, { name: "qualification", label: "Qualification" },
];

export const personalFields: Field[] = [
  { name: "email", label: "Contact email", type: "email", max: 254 }, { name: "phone", label: "Phone", max: 30 },
  { name: "date_of_birth", label: "Date of birth", type: "date" }, { name: "gender", label: "Gender", max: 60 },
  { name: "address_line_1", label: "Address line 1" }, { name: "address_line_2", label: "Address line 2" },
  { name: "city", label: "City", max: 100 }, { name: "state", label: "State", max: 100 },
  { name: "pincode", label: "PIN code", max: 12 }, { name: "profile_photo_url", label: "Profile photo URL", type: "url", max: 2048 },
];

export const financialFields: Field[] = [
  { name: "gross_salary", label: "Monthly gross salary (INR)", max: 13 },
  { name: "bank_account_number", label: "Bank account number", max: 30 }, { name: "bank_ifsc", label: "Bank IFSC", max: 11 },
  { name: "bank_name", label: "Bank name", max: 150 }, { name: "account_holder_name", label: "Account holder name", max: 150 },
];

type Values = Record<string, string | null>;
type Person = Values & { display_name: string; staff_id: string | null; manager_name: string | null; pending: boolean };

export async function readEmployeeRecord(access: OrganizationAccess, userId: number) {
  const own = access.userId === userId;
  const allStaff = access.roles.includes("payroll_admin");
  const hr = access.roles.includes("hr_admin");
  const manager = access.roles.includes("manager");
  const { rows: [work] } = await getDatabase().query<Person>(`
    SELECT u.display_name, p.employee_id AS staff_id, COALESCE(p.employee_id, d.employee_code) AS employee_code,
           COALESCE(d.job_title, p.job_title) AS job_title, m.display_name AS manager_name,
           d.first_name, d.last_name, d.department, d.date_of_joining::text, d.qualification,
           (o.user_id IS NOT NULL AND p.user_id IS NULL) AS pending
    FROM app_users u
    LEFT JOIN staff_profiles p ON p.organization_id = $1 AND p.user_id = u.id
    LEFT JOIN employee_onboarding o ON o.organization_id = $1 AND o.user_id = u.id
    LEFT JOIN app_users m ON m.id = COALESCE(p.manager_user_id, o.manager_user_id)
    LEFT JOIN employee_details d ON d.organization_id = $1 AND d.user_id = u.id
    WHERE u.id = $2 AND EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id = $1 AND user_id = u.id)
      AND ($3::boolean OR $4::boolean OR ($5::boolean AND p.employee_id IS NOT NULL)
           OR ($6::boolean AND p.manager_user_id = $7))
  `, [access.id, userId, own, hr, allStaff, manager, access.userId]);
  if (!work || !own) return work ? { work, privateDetails: null } : null;

  const { rows: [privateDetails] } = await getDatabase().query<Values>(`
    SELECT d.email, d.phone, d.date_of_birth::text, d.gender, d.address_line_1, d.address_line_2,
           d.city, d.state, d.pincode, d.profile_photo_url, d.gross_salary::text,
           CASE WHEN d.bank_account_number IS NOT NULL THEN 'Ending in ' || right(d.bank_account_number, 4) END AS bank_account_number,
           d.bank_ifsc, d.bank_name, d.account_holder_name
    FROM organization_memberships m
    LEFT JOIN employee_details d ON d.organization_id = m.organization_id AND d.user_id = m.user_id
    WHERE m.organization_id = $1 AND m.user_id = $2 LIMIT 1
  `, [access.id, access.userId]);
  return { work, privateDetails: privateDetails ?? {} };
}

export async function readPeopleDirectory(access: OrganizationAccess, search = "") {
  if (!access.roles.includes("hr_admin")) return [];
  const { rows } = await getDatabase().query<{
    id: number; name: string; code: string | null; title: string | null; department: string | null; pending: boolean;
  }>(`
    SELECT u.id, u.display_name AS name, COALESCE(p.employee_id, d.employee_code) AS code,
           COALESCE(d.job_title, p.job_title) AS title, d.department,
           (o.user_id IS NOT NULL AND p.user_id IS NULL) AS pending
    FROM app_users u
    LEFT JOIN staff_profiles p ON p.organization_id = $1 AND p.user_id = u.id
    LEFT JOIN employee_details d ON d.organization_id = $1 AND d.user_id = u.id
    LEFT JOIN employee_onboarding o ON o.organization_id = $1 AND o.user_id = u.id
    WHERE EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id = $1 AND user_id = u.id)
      AND ($2 = '' OR strpos(lower(concat_ws(' ', u.display_name, d.first_name, d.last_name,
        COALESCE(p.employee_id, d.employee_code), COALESCE(d.job_title, p.job_title), d.department)), lower($2)) > 0)
    ORDER BY u.display_name, u.id
  `, [access.id, search]);
  return rows;
}

export async function saveEmployeeDetails(access: OrganizationAccess, userId: number, section: "work" | "personal" | "financial", values: Values) {
  if (section === "personal" ? access.userId !== userId : !access.roles.includes("hr_admin")) return false;
  const fields = section === "personal" ? personalFields : section === "financial" ? financialFields : workFields;
  const columns = fields.map(field => field.name);
  if (section === "work" && Object.hasOwn(values, "employee_code")) columns.push("employee_code");
  const saved = columns.filter(name => Object.hasOwn(values, name));
  if (!saved.length) return true;
  // SQL identifiers come from the fixed field definitions, never from submitted form keys.
  const result = await getDatabase().query(`
    INSERT INTO employee_details (organization_id, user_id, ${saved.join(", ")})
    SELECT $1, $2, ${saved.map((_, index) => `$${index + 3}`).join(", ")}
    WHERE EXISTS (SELECT 1 FROM organization_memberships WHERE organization_id = $1 AND user_id = $2)
    ON CONFLICT (organization_id, user_id) DO UPDATE SET ${saved.map(name => `${name} = EXCLUDED.${name}`).join(", ")}
  `, [access.id, userId, ...saved.map(name => values[name])]);
  return result.rowCount === 1;
}
