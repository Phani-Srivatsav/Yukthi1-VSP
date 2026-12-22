"use server";

import { redirect } from "next/navigation";
import { createEmployeeDraft, parseEmployeeDraft } from "../../../../../lib/employee-onboarding";
import { requireOrganization } from "../../../../../lib/organizations";

export async function addEmployee(slug: string, _state: { error: string }, form: FormData) {
  const access = await requireOrganization(slug, "hr_admin");
  const parsed = parseEmployeeDraft(form);
  if (!parsed.employee) return { error: parsed.error };
  const result = await createEmployeeDraft(access, parsed.employee);
  if ("error" in result) return { error: result.error };
  redirect(`/schools/${encodeURIComponent(slug)}/people/${result.id}?created=1`);
}
