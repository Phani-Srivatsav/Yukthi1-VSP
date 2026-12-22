"use server";

import { createHash } from "node:crypto";
import { requireOrganization } from "../../../../../lib/organizations";
import { createEmployeeDrafts } from "../../../../../lib/employee-onboarding";
import { previewEmployeeImport } from "../../../../../lib/employee-import";

export type ImportState = {
  error: string;
  digest?: string;
  imported?: number;
  preview?: { row: number; name: string; code: string; error?: string }[];
};

export async function importEmployees(slug: string, state: ImportState, form: FormData): Promise<ImportState> {
  const access = await requireOrganization(slug, "hr_admin");
  const file = form.get("csv");
  if (!(file instanceof File) || !file.size || file.size > 128 * 1024) return { error: "Choose a CSV file up to 128 KB." };
  const bytes = Buffer.from(await file.arrayBuffer());
  const digest = createHash("sha256").update(bytes).digest("hex");
  let contents: string;
  try {
    contents = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return { error: "Save the file as UTF-8 CSV and try again." };
  }

  const result = await previewEmployeeImport(access, contents);
  if (result.error) return { error: result.error };
  const preview = result.rows.map(row => ({
    row: row.line,
    name: row.employee ? [row.employee.firstName, row.employee.lastName].filter(Boolean).join(" ") : "",
    code: row.employee?.code ?? "",
    error: row.error,
  }));
  const employees = result.rows.flatMap(row => row.employee ? [row.employee] : []);
  if (employees.length !== preview.length) return { error: "Fix the flagged rows before importing.", preview };
  if (form.get("intent") !== "confirm") return { error: "", preview, digest };
  if (state.digest !== digest) return { error: "The selected file has changed. Preview it again.", preview };
  const saved = await createEmployeeDrafts(access, employees);
  if ("error" in saved) return { error: `Employee row ${saved.index + 1}. ${saved.error}`, preview };
  return { error: "", imported: saved.ids.length };
}
