"use server";

import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requestAttendanceCorrection, reviewAttendanceCorrection } from "../../../../../lib/attendance-corrections";
import { isAttendanceDate, isAttendanceTime } from "../../../../../lib/attendance-csv";
import { requireOrganization } from "../../../../../lib/organizations";

type FormState = { error: string };

export async function submitCorrection(
  slug: string, employeeId: string, date: string, _previous: FormState, form: FormData,
): Promise<FormState> {
  const access = await requireOrganization(slug, "employee");
  if (!isAttendanceDate(date)) notFound();

  const proposedStatus = form.get("status");
  const checkIn = String(form.get("checkIn") ?? "");
  const checkOut = String(form.get("checkOut") ?? "");
  const reason = String(form.get("reason") ?? "").trim();
  if (proposedStatus !== "present" && proposedStatus !== "absent") {
    return { error: "Choose the corrected status." };
  }
  if (proposedStatus === "present" && (!isAttendanceTime(checkIn) || !isAttendanceTime(checkOut) || checkIn >= checkOut)) {
    return { error: "Enter both times, with checkout after check-in." };
  }
  if (!reason || reason.length > 500) return { error: "Enter a reason of up to 500 characters." };

  const result = await requestAttendanceCorrection(access, employeeId, date, {
    status: proposedStatus,
    checkIn: proposedStatus === "present" ? checkIn : null,
    checkOut: proposedStatus === "present" ? checkOut : null,
    reason,
  });
  if (result === "forbidden") notFound();
  if (result === "unassigned") return { error: "Ask HR to assign your manager before sending a request." };
  if (result === "unchanged") return { error: "Change the attendance status or a punch time before submitting." };

  const path = `/schools/${encodeURIComponent(slug)}`;
  revalidatePath(path, "page");
  revalidatePath(path + "/attendance/corrections", "page");
  redirect(path + "/attendance/" + encodeURIComponent(employeeId) + "/" + date + "?result=" + result);
}

export async function submitReview(
  slug: string, id: string, _previous: FormState, form: FormData,
): Promise<FormState> {
  const access = await requireOrganization(slug, "manager");
  if (!/^[1-9]\d{0,18}$/.test(id) || BigInt(id) > BigInt("9223372036854775807")) notFound();
  const decision = form.get("decision");
  const note = String(form.get("note") ?? "").trim();

  if (decision !== "approved" && decision !== "declined" && decision !== "clarification") {
    return { error: "Choose a decision." };
  }
  if (note.length > 500) return { error: "Keep the note to 500 characters or fewer." };
  if (decision !== "approved" && !note) {
    return { error: "Add a note so the employee knows what to do next." };
  }

  const result = await reviewAttendanceCorrection(access, id, decision, note);
  if (result === "forbidden") notFound();
  const path = `/schools/${encodeURIComponent(slug)}`;
  revalidatePath(path, "layout");
  redirect(path + "/attendance/corrections?result=" + result + "#request-" + id);
}
