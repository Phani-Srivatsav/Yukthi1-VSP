"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { maxFileBytes } from "../../../../../lib/attendance-csv";
import { confirmAttendancePreview, createAttendancePreview } from "../../../../../lib/attendance";
import { requireOrganization } from "../../../../../lib/organizations";

export async function previewAttendanceUpload(slug: string, form: FormData) {
  const access = await requireOrganization(slug, "hr_admin");
  const path = `/schools/${encodeURIComponent(slug)}/attendance/import`;
  const file = form.get("attendance");
  if (!(file instanceof File) || !file.name.toLowerCase().endsWith(".csv") || file.size === 0) {
    redirect(path + "?problem=file");
  }
  if (file.size > maxFileBytes) redirect(path + "?problem=size");
  const id = await createAttendancePreview(access, file);
  redirect(path + "?batch=" + id);
}

export async function commitAttendanceUpload(slug: string, id: string) {
  const access = await requireOrganization(slug, "hr_admin");
  const attendancePath = `/schools/${encodeURIComponent(slug)}/attendance`;
  await confirmAttendancePreview(access, id);
  revalidatePath(attendancePath);
  redirect(attendancePath + "/import?batch=" + encodeURIComponent(id));
}
