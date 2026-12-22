"use server";

import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isAttendanceDate } from "../../../../lib/attendance-csv";
import { financialFields, personalFields, readEmployeeRecord, saveEmployeeDetails, workFields } from "../../../../lib/employee-details";
import { readStaff, requireOrganization } from "../../../../lib/organizations";
import { issueEmployeeInvitation } from "../../../../lib/employee-invitations";

export async function createInvitation(slug: string, userId: number) {
  const access = await requireOrganization(slug, "hr_admin");
  if (!Number.isInteger(userId) || userId < 1 || userId > 2147483647) notFound();
  const token = await issueEmployeeInvitation(access, userId);
  if (!token) return { error: "This employee is no longer waiting for an invitation.", url: "" };
  return { error: "", url: new URL(`/invite/${token}`, process.env.BETTER_AUTH_URL).href };
}

type FormState = { error: string };

export async function saveProfile(slug: string, userId: number, section: "work" | "personal" | "financial", _state: FormState, form: FormData): Promise<FormState> {
  if (section !== "work" && section !== "personal" && section !== "financial") notFound();
  const access = await requireOrganization(slug, section === "personal" ? undefined : "hr_admin");
  if (!Number.isInteger(userId) || userId < 1 || userId > 2147483647 || (section === "personal" && userId !== access.userId)) notFound();
  const profile = await readEmployeeRecord(access, userId);
  if (!profile) notFound();

  const fields = section === "work" ? workFields : section === "personal" ? personalFields : financialFields;
  const values: Record<string, string | null> = {};
  for (const field of fields) {
    const value = form.get(field.name);
    if (typeof value !== "string") return { error: `Check the ${field.label.toLowerCase()} field.` };
    const clean = value.trim();
    if (clean.length > (field.max ?? 220)) return { error: `${field.label} is too long.` };
    if (clean && field.type === "date" && !isAttendanceDate(clean)) return { error: `Enter a valid date for ${field.label.toLowerCase()}.` };
    if (clean && field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return { error: "Enter a valid contact email." };
    if (clean && field.type === "url" && !/^https:\/\/[^\s]+$/i.test(clean)) return { error: "Enter an HTTPS profile photo URL." };
    if (section !== "financial" || clean) values[field.name] = field.name === "bank_ifsc" ? clean.toUpperCase() : clean || null;
  }
  if (section === "work" && !profile.work.staff_id) {
    const code = String(form.get("employee_code") ?? "").trim().toUpperCase();
    if (code && !/^[A-Z0-9_-]{1,20}$/.test(code)) return { error: "Use 1–20 letters, numbers, hyphens, or underscores for the employee ID." };
    if (code && (await readStaff(access, code)).length) return { error: "That employee ID is already in use." };
    values.employee_code = code || null;
  }
  if (values.gross_salary && !/^\d{1,10}(?:\.\d{1,2})?$/.test(values.gross_salary)) return { error: "Enter gross salary as an amount in rupees with up to two decimal places." };
  if (values.bank_account_number && !/^\d{6,30}$/.test(values.bank_account_number)) return { error: "Enter the bank account number using 6–30 digits." };
  if (values.bank_ifsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(values.bank_ifsc)) return { error: "Enter an 11-character IFSC." };

  try {
    if (!(await saveEmployeeDetails(access, userId, section, values))) notFound();
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "23505") return { error: "That employee ID is already in use." };
    throw error;
  }
  const school = `/schools/${encodeURIComponent(slug)}`;
  revalidatePath(school, "layout");
  redirect(`${school}/people/${userId}?saved=${section}`);
}
