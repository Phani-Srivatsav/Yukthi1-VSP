import "server-only";
import { createHash, randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { getDatabase } from "./database";
import type { OrganizationAccess } from "./organizations";
import { parseAttendanceCsv } from "./attendance-csv";
import type { AttendanceEntry, AttendanceStatus, ImportIssue, ImportRow } from "./attendance-csv";

type ImportBatch = {
  id: string;
  fileName: string;
  rows: ImportRow[];
  issues: ImportIssue[];
  confirmed: boolean;
  inserted: number | null;
  skipped: number | null;
};

type ClassifiedRow = ImportRow & { outcome: "new" | "existing" | "unknown" | "conflict" };

const attendanceFields = `employee_id AS "employeeId", work_date::text AS "workDate", status,
  left(check_in::text, 5) AS "checkIn", left(check_out::text, 5) AS "checkOut"`;

async function classify(db: Pool | PoolClient, organizationId: number, rows: ImportRow[]) {
  if (!rows.length) return [];
  const result = await db.query<{ line: number; outcome: ClassifiedRow["outcome"] }>(`
    SELECT r.line, CASE
      WHEN staff.employee_id IS NULL THEN 'unknown'
      WHEN existing.employee_id IS NULL THEN 'new'
      WHEN existing.status = r.status
        AND existing.check_in IS NOT DISTINCT FROM r."checkIn"
        AND existing.check_out IS NOT DISTINCT FROM r."checkOut" THEN 'existing'
      ELSE 'conflict'
    END AS outcome
    FROM jsonb_to_recordset($2::jsonb) AS r(
      line integer, "employeeId" text, "workDate" date, status text,
      "checkIn" time, "checkOut" time
    )
    LEFT JOIN staff_profiles staff ON staff.organization_id = $1 AND staff.employee_id = r."employeeId"
    LEFT JOIN attendance_records existing ON existing.organization_id = $1
      AND existing.employee_id = r."employeeId" AND existing.work_date = r."workDate"
  `, [organizationId, JSON.stringify(rows)]);
  const outcomes = new Map(result.rows.map(({ line, outcome }) => [line, outcome]));
  return rows.map((row): ClassifiedRow => ({ ...row, outcome: outcomes.get(row.line) ?? "unknown" }));
}

export function rowIssue(row: ClassifiedRow) {
  if (row.outcome === "unknown") return "Employee ID is outside this school’s staff directory.";
  if (row.outcome === "conflict") return "This day already has a different record. Remove the row from this upload and review the existing day.";
  return null;
}

async function readBatch(db: Pool | PoolClient, access: OrganizationAccess, id: string) {
  const { rows } = await db.query<ImportBatch>(`
    SELECT id, file_name AS "fileName", preview_rows AS rows, validation_issues AS issues,
           confirmed_at IS NOT NULL AS confirmed, inserted_count AS inserted, skipped_count AS skipped
    FROM attendance_imports
    WHERE organization_id = $1 AND uploaded_by = $2 AND id = $3
  `, [access.id, access.userId, id]);
  return rows[0];
}

export async function createAttendancePreview(access: OrganizationAccess, file: File) {
  const bytes = Buffer.from(await file.arrayBuffer());
  const { rows, issues } = parseAttendanceCsv(bytes);
  const id = randomUUID();
  const fileName = file.name.split(/[\\/]/).pop()!.slice(0, 160);
  await getDatabase().query(`
    INSERT INTO attendance_imports
      (id, organization_id, uploaded_by, file_name, file_sha256, preview_rows, validation_issues)
    VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb)
  `, [id, access.id, access.userId, fileName, createHash("sha256").update(bytes).digest("hex"),
    JSON.stringify(rows), JSON.stringify(issues)]);
  return id;
}

export async function getAttendancePreview(access: OrganizationAccess, id: string) {
  const db = getDatabase();
  const batch = await readBatch(db, access, id);
  if (!batch) return undefined;
  return { ...batch, classified: batch.confirmed ? [] : await classify(db, access.id, batch.rows) };
}

export async function confirmAttendancePreview(access: OrganizationAccess, id: string) {
  const db = await getDatabase().connect();
  try {
    await db.query("BEGIN");
    await db.query("SELECT id FROM organizations WHERE id = $1 FOR UPDATE", [access.id]);
    const batch = await readBatch(db, access, id);
    if (!batch || batch.confirmed || batch.issues.length || !batch.rows.length) {
      await db.query("ROLLBACK");
      return;
    }

    const rows = await classify(db, access.id, batch.rows);
    if (rows.some(rowIssue)) {
      await db.query("ROLLBACK");
      return;
    }

    const result = await db.query(`
      INSERT INTO attendance_records
        (organization_id, employee_id, work_date, status, check_in, check_out, import_id, source_line)
      SELECT $1, r."employeeId", r."workDate", r.status, r."checkIn", r."checkOut", $2, r.line
      FROM jsonb_to_recordset($3::jsonb) AS r(
        line integer, "employeeId" text, "workDate" date, status text,
        "checkIn" time, "checkOut" time
      )
      ON CONFLICT (organization_id, employee_id, work_date) DO NOTHING
    `, [access.id, id, JSON.stringify(rows.filter((row) => row.outcome === "new"))]);
    const inserted = result.rowCount ?? 0;
    await db.query(`
      UPDATE attendance_imports
      SET confirmed_at = now(), inserted_count = $2, skipped_count = $3
      WHERE id = $1
    `, [id, inserted, rows.length - inserted]);
    await db.query("COMMIT");
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    db.release();
  }
}

export async function readAttendanceImports(organizationId: number) {
  const { rows } = await getDatabase().query<{
    fileName: string;
    uploadedBy: string;
    confirmedAt: Date;
    inserted: number;
    skipped: number;
  }>(`
    SELECT i.file_name AS "fileName", u.display_name AS "uploadedBy",
           i.confirmed_at AS "confirmedAt", i.inserted_count AS inserted, i.skipped_count AS skipped
    FROM attendance_imports i JOIN app_users u ON u.id = i.uploaded_by
    WHERE i.organization_id = $1 AND i.confirmed_at IS NOT NULL
    ORDER BY i.confirmed_at DESC
    LIMIT 10
  `, [organizationId]);
  return rows;
}

export async function readAttendanceCalendar(access: OrganizationAccess, employeeId: string, month?: string) {
  const db = getDatabase();
  const months = await db.query<{ month: string }>(`
    SELECT to_char(work_date, 'YYYY-MM') AS month FROM attendance_records
    WHERE organization_id = $1 AND employee_id = $2
    UNION
    SELECT to_char(work_date, 'YYYY-MM') FROM campus_check_ins
    WHERE organization_id = $1 AND employee_id = $2
    UNION
    SELECT to_char(starts_on, 'YYYY-MM') FROM leave_requests
    WHERE organization_id = $1 AND employee_id = $2 AND state IN ('pending', 'approved')
    ORDER BY month DESC
  `, [access.id, employeeId]);
  const selectedMonth = month ?? months.rows[0]?.month;
  if (!selectedMonth) return { months: [], selectedMonth, records: [] };

  const { rows } = await db.query<AttendanceEntry>(`
    SELECT ${attendanceFields}
    FROM effective_attendance_records
    WHERE organization_id = $1 AND employee_id = $2
      AND work_date >= $3::date AND work_date < $3::date + interval '1 month'
    ORDER BY work_date
  `, [access.id, employeeId, selectedMonth + "-01"]);
  return { months: months.rows.map((item) => item.month), selectedMonth, records: rows };
}

export async function readAttendanceDay(access: OrganizationAccess, employeeId: string, date: string) {
  const { rows } = await getDatabase().query<AttendanceEntry & {
    originalStatus: AttendanceStatus;
    originalCheckIn: string | null;
    originalCheckOut: string | null;
    fileName: string;
    sourceLine: number;
  }>(`
    SELECT effective.employee_id AS "employeeId", effective.work_date::text AS "workDate", effective.status,
           left(effective.check_in::text, 5) AS "checkIn", left(effective.check_out::text, 5) AS "checkOut",
           original.status AS "originalStatus", left(original.check_in::text, 5) AS "originalCheckIn",
           left(original.check_out::text, 5) AS "originalCheckOut", batch.file_name AS "fileName",
           original.source_line AS "sourceLine"
    FROM effective_attendance_records effective
    JOIN attendance_records original USING (organization_id, employee_id, work_date)
    JOIN attendance_imports batch ON batch.organization_id = original.organization_id AND batch.id = original.import_id
    WHERE effective.organization_id = $1 AND effective.employee_id = $2 AND effective.work_date = $3
  `, [access.id, employeeId, date]);
  return rows[0];
}
