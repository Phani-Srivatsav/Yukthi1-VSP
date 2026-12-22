"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { approvePayroll, preparePayroll } from "../../../../lib/payroll-review";
import { requireOrganization } from "../../../../lib/organizations";

export async function sendForApproval(slug: string, hash: string) {
  const access = await requireOrganization(slug, "payroll_admin");
  if (!/^[a-f0-9]{64}$/.test(hash)) notFound();
  const result = await preparePayroll(access, hash);
  const path = `/schools/${encodeURIComponent(slug)}/payroll`;
  revalidatePath(path);
  redirect(path + "?result=" + result);
}

export async function lockPayroll(slug: string, version: number) {
  const access = await requireOrganization(slug, "payroll_approver");
  if (!Number.isInteger(version) || version < 1 || version > 2147483647) notFound();
  const result = await approvePayroll(access, version);
  const path = `/schools/${encodeURIComponent(slug)}/payroll`;
  revalidatePath(path);
  redirect(path + "?result=" + result);
}
