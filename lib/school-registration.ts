import "server-only";
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { notFound, redirect } from "next/navigation";
import { getDatabase } from "./database";
import { readSession } from "./organizations";

export function canRegisterSchool(session: Awaited<ReturnType<typeof readSession>>) {
  const operator = process.env.SCHOOL_SETUP_OPERATOR_EMAIL?.trim().toLowerCase();
  return Boolean(operator && session?.user.emailVerified && session.user.email.toLowerCase() === operator);
}

export async function requireSchoolSetupOperator() {
  const session = await readSession();
  if (!session) redirect("/sign-in");
  if (!canRegisterSchool(session)) notFound();
}

type Registration = {
  schoolName: string;
  slug: string;
  timeZone: string;
  adminName: string;
  adminEmail: string;
  password: string;
};

export async function registerSchool(input: Registration) {
  const authId = randomUUID();
  const passwordHash = await hashPassword(input.password);
  const db = await getDatabase().connect();
  try {
    await db.query("BEGIN");
    const { rows: [school] } = await db.query<{ id: number }>(
      "INSERT INTO organizations (slug, name, time_zone) VALUES ($1, $2, $3) RETURNING id",
      [input.slug, input.schoolName, input.timeZone],
    );
    const { rowCount } = await db.query(
      'INSERT INTO "user" (id, name, email) SELECT $1, $2, $3 WHERE NOT EXISTS (SELECT 1 FROM "user" WHERE lower(email) = $3) ON CONFLICT (email) DO NOTHING',
      [authId, input.adminName, input.adminEmail],
    );
    if (!rowCount) {
      await db.query("ROLLBACK");
      return "admin-email";
    }
    const { rows: [admin] } = await db.query<{ id: number }>(
      "INSERT INTO app_users (email, display_name, auth_user_id) SELECT $1, $2, $3 WHERE NOT EXISTS (SELECT 1 FROM app_users WHERE lower(email) = $1) ON CONFLICT (email) DO NOTHING RETURNING id",
      [input.adminEmail, input.adminName, authId],
    );
    if (!admin) {
      await db.query("ROLLBACK");
      return "admin-email";
    }
    await db.query(
      `INSERT INTO account (id, "accountId", "providerId", "userId", password)
       VALUES ($1, $2, 'credential', $2, $3)`,
      [randomUUID(), authId, passwordHash],
    );
    await db.query(
      "INSERT INTO organization_memberships (organization_id, user_id, role) VALUES ($1, $2, 'hr_admin')",
      [school.id, admin.id],
    );
    await db.query("COMMIT");
    return "registered";
  } catch (error) {
    await db.query("ROLLBACK");
    if (error && typeof error === "object" && "code" in error && error.code === "23505" &&
      "constraint" in error && error.constraint === "organizations_slug_key") return "slug";
    throw error;
  } finally {
    db.release();
  }
}
