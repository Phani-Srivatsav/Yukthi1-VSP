import "server-only";
import type { PoolClient } from "pg";
import { getDatabase } from "./database";
import { isAttendanceDate } from "./attendance-csv";
import type { OrganizationAccess } from "./organizations";

export function parseEmployeeDraft(form: FormData) {
  const value = (field: string) => {
    const entry = form.get(field);
    return typeof entry === "string" ? entry.trim() : "";
  };
  const firstName = value("firstName");
  const lastName = value("lastName");
  const code = value("code").toUpperCase();
  const email = value("email").toLowerCase();
  const department = value("department");
  const designation = value("designation");
  const joiningDate = value("joiningDate");
  const manager = value("manager");
  const managerId = manager ? Number(manager) : null;

  if (!firstName || firstName.length > 100 || lastName.length > 100) return { error: "Enter the employee’s name." };
  if (!/^[A-Z0-9_-]{1,20}$/.test(code)) return { error: "Use 1 to 20 letters, numbers, hyphens or underscores for the employee ID." };
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid work email." };
  if (!department || department.length > 100 || !designation || designation.length > 100) {
    return { error: "Enter a department and designation of up to 100 characters each." };
  }
  if (!isAttendanceDate(joiningDate)) return { error: "Enter a valid joining date." };
  if (managerId !== null && (!/^\d+$/.test(manager) || managerId < 1 || managerId > 2147483647)) {
    return { error: "Choose a manager from this school." };
  }
  return { employee: { firstName, lastName, code, email, department, designation, joiningDate, managerId } };
}

export type EmployeeDraft = NonNullable<ReturnType<typeof parseEmployeeDraft>["employee"]>;

export async function createEmployeeDraft(access: OrganizationAccess, employee: EmployeeDraft): Promise<{ id: number } | { error: string }> {
  const result = await createEmployeeDrafts(access, [employee]);
  return "error" in result ? { error: result.error } : { id: result.ids[0] };
}

export async function createEmployeeDrafts(access: OrganizationAccess, employees: EmployeeDraft[]): Promise<
  { ids: number[] } | { error: string; index: number }
> {
  if (!access.roles.includes("hr_admin")) return { error: "Only school HR administrators can add employees.", index: 0 };
  const db = await getDatabase().connect();
  const ids: number[] = [];
  try {
    await db.query("BEGIN");
    await db.query("SELECT id FROM organizations WHERE id = $1 FOR UPDATE", [access.id]);
    for (const employee of employees) {
      const result = await insertEmployeeDraft(db, access, employee);
      if ("error" in result) {
        await db.query("ROLLBACK");
        return { error: result.error, index: ids.length };
      }
      ids.push(result.id);
    }
    await db.query("COMMIT");
    return { ids };
  } catch (error) {
    await db.query("ROLLBACK");
    if (error && typeof error === "object" && "code" in error && error.code === "23505") {
      return { error: "That employee ID or email is already in use.", index: ids.length };
    }
    throw error;
  } finally {
    db.release();
  }
}

async function insertEmployeeDraft(db: PoolClient, access: OrganizationAccess, employee: EmployeeDraft): Promise<
  { id: number } | { error: string }
> {
  const checks = await db.query<{ codeInUse: boolean; managerAllowed: boolean }>(`
    SELECT (EXISTS (SELECT 1 FROM staff_profiles WHERE organization_id = $1 AND employee_id = $2)
            OR EXISTS (SELECT 1 FROM employee_details WHERE organization_id = $1 AND employee_code = $2)) AS "codeInUse",
           ($3::int IS NULL OR EXISTS (
             SELECT 1 FROM organization_memberships
             WHERE organization_id = $1 AND user_id = $3 AND role = 'manager'
           )) AS "managerAllowed"
  `, [access.id, employee.code, employee.managerId]);
  if (checks.rows[0].codeInUse || !checks.rows[0].managerAllowed) {
    return { error: checks.rows[0].codeInUse ? "That employee ID is already in use at this school." : "Choose a manager from this school." };
  }

  const { rows: [person] } = await db.query<{ id: number }>(`
    INSERT INTO app_users (email, display_name)
    SELECT $1, $2
    WHERE NOT EXISTS (SELECT 1 FROM app_users WHERE lower(email) = $1)
      AND NOT EXISTS (SELECT 1 FROM "user" WHERE lower(email) = $1)
    ON CONFLICT (email) DO NOTHING RETURNING id
  `, [employee.email, [employee.firstName, employee.lastName].filter(Boolean).join(" ")]);
  if (!person) return { error: "That email already belongs to an account. Use a different work email." };
  await db.query(`
    INSERT INTO organization_memberships (organization_id, user_id, role) VALUES ($1, $2, 'employee')
  `, [access.id, person.id]);
  await db.query(`
    INSERT INTO employee_details
      (organization_id, user_id, employee_code, first_name, last_name, job_title, department, date_of_joining, email)
    VALUES ($1, $2, $3, $4, NULLIF($5, ''), $6, $7, $8, $9)
  `, [access.id, person.id, employee.code, employee.firstName, employee.lastName, employee.designation,
    employee.department, employee.joiningDate, employee.email]);
  await db.query(`
    INSERT INTO employee_onboarding (organization_id, user_id, manager_user_id, created_by) VALUES ($1, $2, $3, $4)
  `, [access.id, person.id, employee.managerId, access.userId]);
  return { id: person.id };
}
