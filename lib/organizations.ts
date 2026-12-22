import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { getAuth, isAuthConfigured } from "./auth";
import { getDatabase } from "./database";

export type Role = "employee" | "manager" | "hr_admin" | "payroll_admin" | "payroll_approver" | "leadership";

export type OrganizationAccess = {
  id: number;
  slug: string;
  name: string;
  timeZone: string;
  userId: number;
  displayName: string;
  roles: Role[];
};

export type Staff = {
  employeeId: string;
  userId: number;
  name: string;
  jobTitle: string;
  managerName: string | null;
  managerId: number | null;
};

export const readSession = cache(async () => {
  if (!isAuthConfigured()) return null;
  return getAuth().api.getSession({ headers: await headers() });
});

export const readOrganizations = cache(async () => {
  const session = await readSession();
  if (!session) return [];

  const { rows } = await getDatabase().query<OrganizationAccess>(`
    SELECT o.id, o.slug, o.name, o.time_zone AS "timeZone", u.id AS "userId",
           u.display_name AS "displayName", array_agg(m.role ORDER BY m.role) AS roles
    FROM app_users u
    JOIN organization_memberships m ON m.user_id = u.id
    JOIN organizations o ON o.id = m.organization_id
    WHERE u.auth_user_id = $1
    GROUP BY o.id, u.id
    ORDER BY o.name, o.slug
  `, [session.user.id]);
  return rows;
});

export async function requireOrganization(slug: string, role?: Role) {
  if (!(await readSession())) redirect("/sign-in");
  const organization = (await readOrganizations()).find((item) => item.slug === slug);
  if (!organization || (role && !organization.roles.includes(role))) notFound();
  return organization;
}

export async function readStaff(organization: OrganizationAccess, employeeId?: string) {
  const canReadDirectory = organization.roles.includes("hr_admin") || organization.roles.includes("payroll_admin");
  const canReadTeam = organization.roles.includes("manager");
  const canReadSelf = organization.roles.includes("employee");

  const { rows } = await getDatabase().query<Staff>(`
    SELECT p.employee_id AS "employeeId", p.user_id AS "userId", person.display_name AS name, COALESCE(d.job_title, p.job_title) AS "jobTitle",
           manager.display_name AS "managerName", p.manager_user_id AS "managerId"
    FROM staff_profiles p
    JOIN app_users person ON person.id = p.user_id
    LEFT JOIN employee_details d ON d.organization_id = p.organization_id AND d.user_id = p.user_id
    LEFT JOIN app_users manager ON manager.id = p.manager_user_id
    WHERE p.organization_id = $1
      AND ($2::text IS NULL OR p.employee_id = $2)
      AND ($3::boolean OR ($4::boolean AND p.manager_user_id = $6) OR ($5::boolean AND p.user_id = $6))
    ORDER BY p.employee_id
  `, [organization.id, employeeId ?? null, canReadDirectory, canReadTeam, canReadSelf, organization.userId]);
  return rows;
}

export async function readManagers(organizationId: number) {
  const { rows } = await getDatabase().query<{ id: number; name: string }>(`
    SELECT u.id, u.display_name AS name
    FROM organization_memberships m
    JOIN app_users u ON u.id = m.user_id
    WHERE m.organization_id = $1 AND m.role = 'manager'
    ORDER BY u.display_name, u.id
  `, [organizationId]);
  return rows;
}
