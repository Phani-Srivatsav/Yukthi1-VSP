"use server";

import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireOrganization } from "../../../../lib/organizations";
import { createSalaryQuery, resolveSalaryQuery, salaryComponents } from "../../../../lib/payslips";

type FormState = { error: string };

export async function sendSalaryQuery(slug: string, id: number, _state: FormState, form: FormData): Promise<FormState> {
  const access = await requireOrganization(slug, "employee");
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) notFound();
  const component = form.get("component");
  if (typeof component !== "string" || !Object.hasOwn(salaryComponents, component)) {
    return { error: "Choose a payslip item." };
  }
  const question = form.get("message");
  if (typeof question !== "string" || !question.trim() || question.trim().length > 1000) {
    return { error: "Enter a question of up to 1,000 characters." };
  }

  const result = await createSalaryQuery(access, id, component as keyof typeof salaryComponents, question.trim());
  if (result === "forbidden") notFound();
  if (result === "open") return { error: "There is already an open query about this payslip item." };
  const school = `/schools/${encodeURIComponent(slug)}`;
  const payslipPath = school + "/payslips/" + id;
  revalidatePath(payslipPath);
  revalidatePath(school + "/payroll/queries");
  redirect(payslipPath + "?result=sent#salary-queries");
}

export async function replyToSalaryQuery(slug: string, id: number, _state: FormState, form: FormData): Promise<FormState> {
  const access = await requireOrganization(slug, "payroll_admin");
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) notFound();
  const reply = form.get("message");
  if (typeof reply !== "string" || !reply.trim() || reply.trim().length > 1000) {
    return { error: "Enter a reply of up to 1,000 characters." };
  }

  const resolved = await resolveSalaryQuery(access, id, reply.trim());
  if (!resolved) return { error: "This query is no longer open. Refresh the page to see the latest status." };
  const school = `/schools/${encodeURIComponent(slug)}`;
  const inbox = school + "/payroll/queries";
  revalidatePath(inbox);
  revalidatePath(school + "/payslips/[id]", "page");
  redirect(inbox + "?result=resolved#query-" + id);
}
