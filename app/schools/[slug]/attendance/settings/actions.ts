"use server";

import { redirect } from "next/navigation";
import { getDatabase } from "../../../../../lib/database";
import { isAttendanceDate } from "../../../../../lib/attendance-csv";
import { requireOrganization } from "../../../../../lib/organizations";

function selectedWeekdays(form: FormData) {
  return [...new Set(form.getAll("weekday").map(Number))].filter(day => Number.isInteger(day) && day >= 1 && day <= 7).sort();
}

export async function saveAttendanceSettings(slug: string, operation: "school" | "staff" | "holiday" | "remove-holiday" | "policy", form: FormData) {
  const access = await requireOrganization(slug, "hr_admin");
  const db = getDatabase();
  const path = `/schools/${encodeURIComponent(slug)}/attendance/settings`;
  const invalid = () => redirect(path + "?result=invalid");
  const weekdays = selectedWeekdays(form);

  if (operation === "school") {
    if (!weekdays.length) invalid();
    await db.query(`
      INSERT INTO school_attendance_settings (organization_id, weekdays) VALUES ($1, $2)
      ON CONFLICT (organization_id) DO UPDATE SET weekdays = EXCLUDED.weekdays
    `, [access.id, weekdays]);
  }
  if (operation === "staff") {
    const employee = String(form.get("employee") ?? "");
    if (form.get("mode") === "default") {
      await db.query("DELETE FROM staff_work_schedules WHERE organization_id = $1 AND employee_id = $2", [access.id, employee]);
    } else {
      if (!weekdays.length) invalid();
      const result = await db.query(`
        INSERT INTO staff_work_schedules (organization_id, employee_id, weekdays)
        SELECT organization_id, employee_id, $3 FROM staff_profiles WHERE organization_id = $1 AND employee_id = $2
        ON CONFLICT (organization_id, employee_id) DO UPDATE SET weekdays = EXCLUDED.weekdays
      `, [access.id, employee, weekdays]);
      if (!result.rowCount) invalid();
    }
  }
  if (operation === "holiday" || operation === "remove-holiday") {
    const date = String(form.get("date") ?? "");
    const name = String(form.get("name") ?? "").trim();
    if (!isAttendanceDate(date) || (operation === "holiday" && (!name || name.length > 100))) invalid();
    if (operation === "remove-holiday") {
      await db.query("DELETE FROM school_holidays WHERE organization_id = $1 AND work_date = $2", [access.id, date]);
    } else {
      await db.query(`
        INSERT INTO school_holidays (organization_id, work_date, name) VALUES ($1, $2, $3)
        ON CONFLICT (organization_id, work_date) DO UPDATE SET name = EXCLUDED.name
      `, [access.id, date, name]);
    }
  }
  if (operation === "policy") {
    const values = ["personal", "sick", "other"].map(kind => String(form.get(kind) ?? ""));
    if (values.some(value => value !== "" && (!/^\d{1,3}$/.test(value) || Number(value) > 366))) invalid();
    await db.query(`
      INSERT INTO school_attendance_settings (organization_id, personal_days, sick_days, other_days) VALUES ($1, $2, $3, $4)
      ON CONFLICT (organization_id) DO UPDATE SET personal_days = EXCLUDED.personal_days,
        sick_days = EXCLUDED.sick_days, other_days = EXCLUDED.other_days
    `, [access.id, ...values.map(value => value === "" ? null : Number(value))]);
  }
  const employee = operation === "staff" ? String(form.get("employee") ?? "") : "";
  redirect(path + "?result=saved" + (employee ? "&employee=" + encodeURIComponent(employee) : ""));
}
