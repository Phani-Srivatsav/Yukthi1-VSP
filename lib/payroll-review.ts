import "server-only";
import { createHash } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { notFound } from "next/navigation";
import { getDatabase } from "./database";
import { requireOrganization } from "./organizations";
import type { OrganizationAccess } from "./organizations";

type DateRange = { id: number; startsOn: string; endsOn: string; cutoffAt: Date };
type StaffDay = {
  employeeId: string;
  employeeName: string;
  workDate: string;
  outcome: "payable" | "unpaid" | "unresolved";
  exception: string | null;
  correctionId: string | null;
  isLateCorrection: boolean;
  sourceLine: number | null;
  checkIn: string | null;
  checkOut: string | null;
};
type StaffTotals = {
  employeeId: string; employeeName: string; scheduled: number;
  payable: number; unpaid: number; unresolved: number;
};
type Snapshot = { staff: StaffTotals[]; days: StaffDay[] };
type Revision = {
  version: number;
  state: "pending" | "approved" | "superseded";
  snapshot: Snapshot;
  hash: string;
  preparer: string;
  preparedBy: number;
  preparedAt: Date;
  approver: string | null;
  approvedAt: Date | null;
};

export async function requirePayrollAccess(slug: string) {
  const access = await requireOrganization(slug);
  if (!access.roles.includes("payroll_admin") && !access.roles.includes("payroll_approver")) notFound();
  return access;
}

async function readPeriod(db: Pool | PoolClient, organizationId: number) {
  const { rows } = await db.query<DateRange>(`
    SELECT id, starts_on::text AS "startsOn", ends_on::text AS "endsOn", cutoff_at AS "cutoffAt"
    FROM payroll_periods WHERE organization_id = $1 ORDER BY starts_on DESC LIMIT 1
  `, [organizationId]);
  return rows[0];
}

async function snapshotAttendance(db: Pool | PoolClient, organizationId: number, period: DateRange) {
  const { rows: days } = await db.query<StaffDay>(`
    SELECT p.employee_id AS "employeeId", person.display_name AS "employeeName",
           schedule.work_date::text AS "workDate",
           CASE
             WHEN open_request.state IS NOT NULL OR attendance.status IS NULL OR attendance.status = 'missing_checkout' THEN 'unresolved'
             WHEN attendance.status = 'present' THEN 'payable'
             ELSE 'unpaid'
           END AS outcome,
           CASE
             WHEN open_request.state = 'pending' THEN 'Correction awaiting manager'
             WHEN open_request.state = 'clarification' THEN 'Correction needs clarification'
             WHEN attendance.status IS NULL THEN 'Missing attendance record'
             WHEN attendance.status = 'missing_checkout' THEN 'Missing checkout'
           END AS exception,
           attendance.correction_id::text AS "correctionId",
           COALESCE(approved.reviewed_at > period.cutoff_at, false) AS "isLateCorrection",
           attendance.source_line AS "sourceLine",
           left(attendance.check_in::text, 5) AS "checkIn",
           left(attendance.check_out::text, 5) AS "checkOut"
    FROM payroll_periods period
    JOIN staff_profiles p ON p.organization_id = period.organization_id
    JOIN app_users person ON person.id = p.user_id
    CROSS JOIN LATERAL unnest(period.scheduled_dates) AS schedule(work_date)
    LEFT JOIN effective_attendance_records attendance
      ON attendance.organization_id = p.organization_id AND attendance.employee_id = p.employee_id
         AND attendance.work_date = schedule.work_date
    LEFT JOIN attendance_corrections approved ON approved.id = attendance.correction_id
    LEFT JOIN LATERAL (
       SELECT state FROM attendance_corrections
       WHERE organization_id = p.organization_id AND employee_id = p.employee_id AND work_date = schedule.work_date
       ORDER BY id DESC LIMIT 1
    ) open_request ON open_request.state IN ('pending', 'clarification')
    WHERE period.organization_id = $1 AND period.id = $2
      AND NOT EXISTS (
        SELECT 1 FROM employee_onboarding o
        WHERE o.organization_id = p.organization_id AND o.user_id = p.user_id
      )
    ORDER BY p.employee_id, schedule.work_date
  `, [organizationId, period.id]);

  const staff = new Map<string, StaffTotals>();
  for (const day of days) {
    const record = staff.get(day.employeeId) ?? {
      employeeId: day.employeeId, employeeName: day.employeeName, scheduled: 0,
      payable: 0, unpaid: 0, unresolved: 0,
    };
    record.scheduled++;
    record[day.outcome]++;
    staff.set(day.employeeId, record);
  }
  const snapshot: Snapshot = { staff: [...staff.values()], days };
  return {
    snapshot,
    hash: createHash("sha256").update(JSON.stringify(snapshot)).digest("hex"),
    ready: days.length > 0 && !days.some((day) => day.outcome === "unresolved"),
  };
}

const revisionFields = `r.version, r.state, r.snapshot, r.snapshot_hash AS hash,
  author.display_name AS preparer, r.prepared_by AS "preparedBy", r.prepared_at AS "preparedAt",
  approver.display_name AS approver, r.approved_at AS "approvedAt"`;

const revisionPeople = `
  JOIN app_users author ON author.id = r.prepared_by
  LEFT JOIN app_users approver ON approver.id = r.approved_by
`;

export async function readPayrollWorkspace(access: OrganizationAccess) {
  const db = getDatabase();
  const period = await readPeriod(db, access.id);
  if (!period) return undefined;
  const [current, history] = await Promise.all([
    snapshotAttendance(db, access.id, period),
    db.query<Omit<Revision, "snapshot">>(`
      SELECT r.version, r.state, r.snapshot_hash AS hash,
             author.display_name AS preparer, r.prepared_by AS "preparedBy", r.prepared_at AS "preparedAt",
             approver.display_name AS approver, r.approved_at AS "approvedAt"
      FROM payroll_revisions r ${revisionPeople}
      WHERE r.organization_id = $1 AND r.period_id = $2 ORDER BY r.version DESC
    `, [access.id, period.id]),
  ]);
  return { period, current, history: history.rows };
}

export async function readPayrollRevision(access: OrganizationAccess, periodId: number, version: number) {
  const { rows } = await getDatabase().query<Revision>(`
    SELECT ${revisionFields}
    FROM payroll_revisions r ${revisionPeople}
    WHERE r.organization_id = $1 AND r.period_id = $2 AND r.version = $3
  `, [access.id, periodId, version]);
  return rows[0];
}

async function payrollTransaction<Result>(
  access: OrganizationAccess, work: (db: PoolClient, period: DateRange) => Promise<Result>,
) {
  const db = await getDatabase().connect();
  try {
    await db.query("BEGIN");
    await db.query("SELECT id FROM organizations WHERE id = $1 FOR UPDATE", [access.id]);
    const period = await readPeriod(db, access.id);
    const result = period ? await work(db, period) : "unavailable" as const;
    await db.query("COMMIT");
    return result;
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    db.release();
  }
}

export async function preparePayroll(access: OrganizationAccess, viewedHash: string) {
  return payrollTransaction(access, async (db, period) => {
    if (Date.now() < period.cutoffAt.getTime()) return "before-cutoff";
    const current = await snapshotAttendance(db, access.id, period);
    if (!current.ready) return "unresolved";
    if (current.hash !== viewedHash) return "stale";

    const key = [access.id, period.id];
    const { rows } = await db.query<{ version: number; state: Revision["state"]; hash: string }>(`
      SELECT version, state, snapshot_hash AS hash FROM payroll_revisions
      WHERE organization_id = $1 AND period_id = $2
      ORDER BY version DESC LIMIT 1
    `, key);
    const latest = rows[0];
    if (latest?.hash === current.hash) return latest.state === "approved" ? "unchanged" : "prepared";

    await db.query(`
      UPDATE payroll_revisions SET state = 'superseded'
      WHERE organization_id = $1 AND period_id = $2 AND state = 'pending'
    `, key);
    await db.query(`
      INSERT INTO payroll_revisions (organization_id, period_id, version, snapshot, snapshot_hash, prepared_by)
      VALUES ($1,$2,$3,$4::jsonb,$5,$6)
    `, [...key, (latest?.version ?? 0) + 1, JSON.stringify(current.snapshot), current.hash, access.userId]);
    return "prepared";
  });
}

export async function approvePayroll(access: OrganizationAccess, version: number) {
  return payrollTransaction(access, async (db, period) => {
    const key = [access.id, period.id, version];
    const { rows } = await db.query<{ state: Revision["state"]; preparedBy: number; hash: string }>(`
      SELECT state, prepared_by AS "preparedBy", snapshot_hash AS hash FROM payroll_revisions
      WHERE organization_id = $1 AND period_id = $2 AND version = $3
    `, key);
    const revision = rows[0];
    if (!revision || revision.state === "superseded") return "stale";
    if (revision.state === "approved") return "approved";
    if (revision.preparedBy === access.userId) return "separate-reviewer";
    if (Date.now() < period.cutoffAt.getTime()) return "before-cutoff";
    const current = await snapshotAttendance(db, access.id, period);
    if (!current.ready || current.hash !== revision.hash) return "stale";

    await db.query(`
      UPDATE payroll_revisions
      SET state = 'approved', approved_by = $4, approved_at = now()
      WHERE organization_id = $1 AND period_id = $2 AND version = $3 AND state = 'pending'
    `, [...key, access.userId]);
    return "approved";
  });
}

export async function readApprovedPayroll(access: OrganizationAccess, version: number) {
  const period = await readPeriod(getDatabase(), access.id);
  if (!period) return undefined;
  const revision = await readPayrollRevision(access, period.id, version);
  return revision?.state === "approved" ? { period, revision } : undefined;
}
