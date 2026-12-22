import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { getDatabase } from "./database";
import type { OrganizationAccess } from "./organizations";

function digest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function validToken(token: string) {
  return /^[a-zA-Z0-9_-]{43}$/.test(token);
}

export async function issueEmployeeInvitation(access: OrganizationAccess, userId: number) {
  if (!access.roles.includes("hr_admin")) return null;
  const token = randomBytes(32).toString("base64url");
  const result = await getDatabase().query(`
    UPDATE employee_onboarding SET invitation_digest = $3,
      invitation_expires_at = clock_timestamp() + interval '7 days'
    WHERE organization_id = $1 AND user_id = $2 AND activated_at IS NULL
  `, [access.id, userId, digest(token)]);
  return result.rowCount ? token : null;
}

export async function readEmployeeInvitation(token: string) {
  if (!validToken(token)) return null;
  const { rows: [invite] } = await getDatabase().query<{ school: string; name: string }>(`
    SELECT s.name AS school, u.display_name AS name
    FROM employee_onboarding o JOIN organizations s ON s.id = o.organization_id
    JOIN app_users u ON u.id = o.user_id
    WHERE o.invitation_digest = $1 AND o.invitation_expires_at > clock_timestamp() AND o.activated_at IS NULL
  `, [digest(token)]);
  return invite ?? null;
}

export async function activateEmployee(token: string, password: string) {
  if (!validToken(token) || !await readEmployeeInvitation(token)) return "invalid";
  const passwordHash = await hashPassword(password);
  const db = await getDatabase().connect();
  try {
    await db.query("BEGIN");
    const { rows: [invite] } = await db.query<{
      schoolId: number; userId: number; email: string; name: string; code: string | null;
      title: string | null; joiningDate: string | null; managerId: number | null;
    }>(`
      SELECT o.organization_id AS "schoolId", o.user_id AS "userId", u.email,
        COALESCE(NULLIF(concat_ws(' ', d.first_name, d.last_name), ''), u.display_name) AS name,
        d.employee_code AS code, d.job_title AS title, d.date_of_joining::text AS "joiningDate", m.user_id AS "managerId"
      FROM employee_onboarding o
      JOIN app_users u ON u.id = o.user_id
      JOIN employee_details d USING (organization_id, user_id)
      LEFT JOIN organization_memberships m
        ON m.organization_id = o.organization_id AND m.user_id = o.manager_user_id AND m.role = 'manager'
      WHERE o.invitation_digest = $1 AND o.invitation_expires_at > clock_timestamp()
        AND o.activated_at IS NULL AND u.auth_user_id IS NULL
      FOR UPDATE OF o, u, d
    `, [digest(token)]);
    if (!invite || !invite.code || !invite.title || !invite.joiningDate) {
      await db.query("ROLLBACK");
      return invite ? "profile" : "invalid";
    }
    const authId = randomUUID();
    await db.query('INSERT INTO "user" (id, name, email) VALUES ($1, $2, $3)', [authId, invite.name, invite.email]);
    await db.query(`
      INSERT INTO account (id, "accountId", "providerId", "userId", password)
      VALUES ($1, $2, 'credential', $2, $3)
    `, [randomUUID(), authId, passwordHash]);
    await db.query("UPDATE app_users SET auth_user_id = $2, display_name = $3 WHERE id = $1",
      [invite.userId, authId, invite.name]);
    await db.query(`
      INSERT INTO staff_profiles (organization_id, employee_id, user_id, job_title, manager_user_id) VALUES ($1, $2, $3, $4, $5)
    `, [invite.schoolId, invite.code, invite.userId, invite.title, invite.managerId]);
    await db.query(`
      UPDATE employee_onboarding SET activated_at = clock_timestamp(), invitation_digest = NULL, invitation_expires_at = NULL
      WHERE organization_id = $1 AND user_id = $2
    `, [invite.schoolId, invite.userId]);
    await db.query("COMMIT");
    return "activated";
  } catch (error) {
    await db.query("ROLLBACK");
    if (error && typeof error === "object" && "code" in error && error.code === "23505") return "profile";
    throw error;
  } finally {
    db.release();
  }
}
