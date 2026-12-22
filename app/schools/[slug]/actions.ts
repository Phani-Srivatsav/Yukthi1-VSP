"use server";

import { redirect } from "next/navigation";
import { getDatabase } from "../../../lib/database";
import { requireOrganization } from "../../../lib/organizations";

function finish(slug: string, result: "saved" | "invalid") {
  redirect(`/schools/${encodeURIComponent(slug)}?result=${result}`);
}

export async function updateSchool(slug: string, form: FormData) {
  const organization = await requireOrganization(slug, "hr_admin");
  const name = String(form.get("name") ?? "").trim();
  const timeZone = String(form.get("timeZone") ?? "").trim();
  const supportedZones = Intl.supportedValuesOf("timeZone");
  const validTimeZone = timeZone === "UTC" || timeZone === organization.timeZone ||
    supportedZones.includes(timeZone) || timeZone === "Asia/Kolkata";

  if (!name || name.length > 100 || !validTimeZone) finish(slug, "invalid");
  await getDatabase().query(
    "UPDATE organizations SET name = $1, time_zone = $2 WHERE id = $3",
    [name, timeZone, organization.id],
  );
  finish(slug, "saved");
}

export async function updateManager(slug: string, employeeId: string, form: FormData) {
  const organization = await requireOrganization(slug, "hr_admin");
  const rawManager = String(form.get("managerId") ?? "");
  const managerId = Number(rawManager);
  if (!/^\d+$/.test(rawManager) || !Number.isSafeInteger(managerId) || managerId > 2147483647) {
    finish(slug, "invalid");
  }

  const result = await getDatabase().query(`
    UPDATE staff_profiles p SET manager_user_id = m.user_id
    FROM organization_memberships m
    WHERE p.organization_id = $1 AND p.employee_id = $2
      AND m.organization_id = p.organization_id AND m.user_id = $3
      AND m.role = 'manager' AND p.user_id <> m.user_id
  `, [organization.id, employeeId, managerId]);

  finish(slug, result.rowCount ? "saved" : "invalid");
}
