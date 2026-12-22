import "server-only";
import { parse } from "csv-parse/sync";
import { getDatabase } from "./database";
import { parseEmployeeDraft, type EmployeeDraft } from "./employee-onboarding";
import type { OrganizationAccess } from "./organizations";

export const employeeCsvHeaders = [
  "employee_id", "first_name", "last_name", "work_email", "department", "designation", "joining_date", "manager_email",
];

type ImportRow = { line: number; employee?: EmployeeDraft; error?: string };

export async function previewEmployeeImport(access: OrganizationAccess, message: string) {
  let parsed: string[][];
  try {
    parsed = parse(message, { bom: true, trim: true, skip_empty_lines: true });
  } catch {
    return { error: "Check that each row has the expected CSV columns and valid quoting.", rows: [] as ImportRow[] };
  }
  const [header, ...data] = parsed;
  if (header?.join(",") !== employeeCsvHeaders.join(",")) {
    return { error: "Use the headings and column order in the employee CSV template.", rows: [] as ImportRow[] };
  }
  if (!data.length || data.length > 100) return { error: "Include 1 to 100 employees per import.", rows: [] as ImportRow[] };

  const db = getDatabase();
  const [managers, codes, emails] = await Promise.all([
    db.query<{ id: number; email: string }>(`
      SELECT u.id, lower(u.email) AS email FROM organization_memberships m JOIN app_users u ON u.id = m.user_id
      WHERE m.organization_id = $1 AND m.role = 'manager'
    `, [access.id]),
    db.query<{ code: string }>(`
      SELECT employee_id AS code FROM staff_profiles WHERE organization_id = $1
      UNION SELECT employee_code AS code FROM employee_details WHERE organization_id = $1 AND employee_code IS NOT NULL
    `, [access.id]),
    db.query<{ email: string }>(`
      SELECT lower(email) AS email FROM app_users WHERE lower(email) = ANY($1::text[])
      UNION SELECT lower(email) FROM "user" WHERE lower(email) = ANY($1::text[])
    `, [data.map(row => row[3].toLowerCase())]),
  ]);
  const managerByEmail = new Map(managers.rows.map(manager => [manager.email, manager.id]));
  const usedCodes = new Set(codes.rows.map(row => row.code));
  const usedEmails = new Set(emails.rows.map(row => row.email));

  const rows = data.map((row, index): ImportRow => {
    const [code, firstName, lastName, email, department, designation, joiningDate, managerEmail] = row;
    const line = index + 1;
    const managerId = managerByEmail.get(managerEmail.toLowerCase());
    if (managerEmail && !managerId) return { line, error: "The manager email does not belong to a manager at this school." };
    const form = new FormData();
    for (const [key, value] of Object.entries({
      code, firstName, lastName, email, department, designation, joiningDate, manager: managerId?.toString() ?? "",
    })) form.set(key, value);
    const validated = parseEmployeeDraft(form);
    if (!validated.employee) return { line, error: validated.error };
    if (usedCodes.has(validated.employee.code)) return { line, error: "This employee ID is already in use or repeated in the file." };
    if (usedEmails.has(validated.employee.email)) return { line, error: "This email is already in use or repeated in the file." };
    usedCodes.add(validated.employee.code);
    usedEmails.add(validated.employee.email);
    return { line, employee: validated.employee };
  });
  return { error: "", rows };
}
