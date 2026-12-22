"use server";

import { registerSchool, requireSchoolSetupOperator } from "../../../lib/school-registration";

type Field = "schoolName" | "slug" | "timeZone" | "adminName" | "adminEmail" | "password";
export type RegistrationState =
  | { status: "idle" }
  | { status: "error"; field?: Field; message: string }
  | { status: "registered"; schoolName: string; adminEmail: string };

export async function createSchool(_previous: RegistrationState, form: FormData): Promise<RegistrationState> {
  await requireSchoolSetupOperator();
  function value(field: Field) {
    const entry = form.get(field);
    return typeof entry === "string" ? entry : "";
  }
  const schoolName = value("schoolName").trim();
  const slug = value("slug").trim().toLowerCase();
  const timeZone = value("timeZone").trim();
  const adminName = value("adminName").trim();
  const adminEmail = value("adminEmail").trim().toLowerCase();
  const password = value("password");

  if (!schoolName || schoolName.length > 100) return { status: "error", field: "schoolName", message: "Enter a school name of up to 100 characters." };
  if (slug.length < 2 || slug.length > 60 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return { status: "error", field: "slug", message: "Use 2 to 60 letters, numbers, or single hyphens between words for the school address." };
  }
  try {
    if (!timeZone || timeZone.length > 80 || !/^(?:UTC|[A-Za-z_+-]+(?:\/[A-Za-z0-9_+-]+)+)$/.test(timeZone)) throw new RangeError();
    new Intl.DateTimeFormat("en-IN", { timeZone });
  } catch {
    return { status: "error", field: "timeZone", message: "Enter a valid time zone such as Asia/Kolkata." };
  }
  if (!adminName || adminName.length > 100) return { status: "error", field: "adminName", message: "Enter the administrator’s full name." };
  if (adminEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
    return { status: "error", field: "adminEmail", message: "Enter a valid email for the administrator." };
  }
  if (password.length < 12 || password.length > 128 || !password.trim()) {
    return { status: "error", field: "password", message: "Use an initial password of 12 to 128 characters." };
  }

  const outcome = await registerSchool({ schoolName, slug, timeZone, adminName, adminEmail, password });
  if (outcome === "slug") return { status: "error", field: "slug", message: "That school address is already in use. Choose another." };
  if (outcome === "admin-email") return { status: "error", field: "adminEmail", message: "An account already uses that email. Enter a new email for this administrator." };
  return { status: "registered", schoolName, adminEmail };
}
