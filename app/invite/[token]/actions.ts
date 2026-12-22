"use server";

import { activateEmployee } from "../../../lib/employee-invitations";

export async function acceptInvitation(token: string, _state: { error: string; activated: boolean }, form: FormData) {
  const password = form.get("password");
  if (typeof password !== "string" || password.length < 12 || password.length > 128 || !password.trim()) {
    return { error: "Choose a password of 12 to 128 characters.", activated: false };
  }
  if (password !== form.get("confirmation")) return { error: "The passwords do not match.", activated: false };
  const outcome = await activateEmployee(token, password);
  if (outcome === "activated") return { error: "", activated: true };
  return {
    error: outcome === "profile"
      ? "HR needs to check your work profile before activation."
      : "This link is no longer available. Ask HR for a new invitation.",
    activated: false,
  };
}
