"use server";

import { redirect } from "next/navigation";
import { getDatabase } from "../../../../../lib/database";
import { requireOrganization } from "../../../../../lib/organizations";

export async function updateLeadershipAccess(slug: string, form: FormData) {
  const access = await requireOrganization(slug, "hr_admin");
  const id = Number(form.get("user"));
  const mode = form.get("mode");
  const path = `/schools/${encodeURIComponent(slug)}/leadership/access`;
  if (!Number.isInteger(id) || id < 1 || id > 2147483647 || (mode !== "grant" && mode !== "remove")) redirect(path + "?result=invalid");
  const db = getDatabase();
  if (mode === "grant") {
    const result = await db.query(`
      INSERT INTO organization_memberships (organization_id, user_id, role)
      SELECT DISTINCT organization_id, user_id, 'leadership' FROM organization_memberships
      WHERE organization_id = $1 AND user_id = $2 ON CONFLICT DO NOTHING
    `, [access.id, id]);
    if (!result.rowCount) redirect(path + "?result=invalid");
  } else {
    const result = await db.query(`
      DELETE FROM organization_memberships
      WHERE organization_id = $1 AND user_id = $2 AND role = 'leadership'
    `, [access.id, id]);
    if (!result.rowCount) redirect(path + "?result=invalid");
  }
  redirect(path + "?result=saved");
}
