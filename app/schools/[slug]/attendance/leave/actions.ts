"use server";

import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isAttendanceDate } from "../../../../../lib/attendance-csv";
import { createLeaveRequest, leaveKinds, recordCampusCheckIn, reviewLeaveRequest, withdrawLeaveRequest } from "../../../../../lib/campus-attendance";
import { requireOrganization } from "../../../../../lib/organizations";

type FormState = { error: string };

export async function checkInOnCampus(slug: string) {
  const access = await requireOrganization(slug, "employee");
  const staff = await recordCampusCheckIn(access);
  if (!staff) notFound();
  const path = `/schools/${encodeURIComponent(slug)}/attendance`;
  revalidatePath(path);
  redirect(`${path}?employee=${encodeURIComponent(staff.employeeId)}&month=${staff.workDate.slice(0, 7)}#campus-check-in`);
}

export async function sendLeaveRequest(slug: string, _state: FormState, form: FormData): Promise<FormState> {
  const access = await requireOrganization(slug, "employee");
  const startsOn = String(form.get("startsOn") ?? "");
  const endsOn = String(form.get("endsOn") ?? "");
  const kind = String(form.get("kind") ?? "");
  const reason = String(form.get("reason") ?? "").trim();
  if (!isAttendanceDate(startsOn) || !isAttendanceDate(endsOn) || endsOn < startsOn) {
    return { error: "Enter a valid start date and an end date on or after the start date." };
  }
  if (!Object.hasOwn(leaveKinds, kind)) return { error: "Choose a leave type." };
  if (Date.parse(endsOn) - Date.parse(startsOn) >= 366 * 86400000) return { error: "Choose a range of 366 days or fewer." };
  if (reason.length > 500) return { error: "Keep your note to 500 characters or fewer." };

  const result = await createLeaveRequest(access, { startsOn, endsOn }, kind as keyof typeof leaveKinds, reason);
  if (result === "forbidden") notFound();
  if (result === "unassigned") return { error: "Ask HR to assign your manager before requesting leave." };
  if (result === "overlap") return { error: "These dates overlap a pending or approved leave request." };
  if (result === "no-workdays") return { error: "Choose dates that include at least one scheduled workday." };
  if (result === "allowance") return { error: "This request exceeds your available leave allowance for the selected dates." };
  const path = `/schools/${encodeURIComponent(slug)}/attendance`;
  revalidatePath(path, "layout");
  redirect(path + "/leave?result=sent#my-leave-heading");
}

export async function withdrawLeave(slug: string, id: number) {
  const access = await requireOrganization(slug, "employee");
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) notFound();
  const success = await withdrawLeaveRequest(access, id);
  const path = `/schools/${encodeURIComponent(slug)}/attendance`;
  revalidatePath(path, "layout");
  redirect(`${path}/leave?result=${success ? "withdrawn" : "unavailable"}#my-leave-${id}`);
}

export async function decideLeaveRequest(slug: string, id: number, _state: FormState, form: FormData): Promise<FormState> {
  const access = await requireOrganization(slug, "manager");
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) notFound();
  const state = form.get("decision");
  const note = String(form.get("note") ?? "").trim();
  if (state !== "approved" && state !== "declined") return { error: "Choose a decision." };
  if (note.length > 500) return { error: "Keep your note to 500 characters or fewer." };
  if (state === "declined" && !note) return { error: "Enter a reason when declining a request." };
  if (!(await reviewLeaveRequest(access, id, state, note))) return { error: "This request is no longer available for your review." };
  const path = `/schools/${encodeURIComponent(slug)}/attendance`;
  revalidatePath(path, "layout");
  redirect(path + "/leave?result=reviewed#leave-" + id);
}
