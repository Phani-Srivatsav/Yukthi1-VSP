import "server-only";
import type { PoolClient } from "pg";
import { getDatabase } from "./database";
import type { OrganizationAccess } from "./organizations";
import type { AttendanceStatus } from "./attendance-csv";

export type CorrectionState = "pending" | "approved" | "declined" | "clarification";
export type RequestInput = {
  status: "present" | "absent";
  checkIn: string | null;
  checkOut: string | null;
  reason: string;
};
export type Correction = {
  id: string;
  employeeId: string;
  employeeName: string;
  workDate: string;
  originalStatus: AttendanceStatus;
  originalCheckIn: string | null;
  originalCheckOut: string | null;
  requestedStatus: RequestInput["status"];
  requestedCheckIn: string | null;
  requestedCheckOut: string | null;
  state: CorrectionState;
  reason: string;
  createdAt: Date;
  reviewer: string | null;
  reviewedAt: Date | null;
  reviewNote: string | null;
};

const correctionFields = `
  c.id::text, c.employee_id AS "employeeId", employee.display_name AS "employeeName",
  c.work_date::text AS "workDate", c.original_status AS "originalStatus",
  left(c.original_check_in::text, 5) AS "originalCheckIn",
  left(c.original_check_out::text, 5) AS "originalCheckOut",
  c.requested_status AS "requestedStatus", left(c.requested_check_in::text, 5) AS "requestedCheckIn",
  left(c.requested_check_out::text, 5) AS "requestedCheckOut", c.state, c.reason,
  c.created_at AS "createdAt", reviewer.display_name AS reviewer,
  c.reviewed_at AS "reviewedAt", c.review_note AS "reviewNote"
`;

async function correctionTransaction<Result>(organizationId: number, work: (client: PoolClient) => Promise<Result>) {
  const client = await getDatabase().connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT id FROM organizations WHERE id = $1 FOR UPDATE", [organizationId]);
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function requestAttendanceCorrection(
  access: OrganizationAccess, employeeId: string, date: string, proposed: RequestInput,
) {
  return correctionTransaction(access.id, async (client) => {
    const day = await client.query(`
      SELECT p.manager_user_id AS "managerId"
      FROM attendance_records a
      JOIN staff_profiles p USING (organization_id, employee_id)
      WHERE a.organization_id = $1 AND a.employee_id = $2 AND a.work_date = $3 AND p.user_id = $4
      FOR UPDATE OF a, p
    `, [access.id, employeeId, date, access.userId]);
    if (!day.rowCount) return "forbidden";
    if (!day.rows[0].managerId) return "unassigned";

    const current = await client.query<{
      status: AttendanceStatus; checkIn: string | null; checkOut: string | null;
    }>(`
      SELECT status, left(check_in::text, 5) AS "checkIn", left(check_out::text, 5) AS "checkOut"
      FROM effective_attendance_records
      WHERE organization_id = $1 AND employee_id = $2 AND work_date = $3
    `, [access.id, employeeId, date]);
    const original = current.rows[0];
    if (original.status === proposed.status && original.checkIn === proposed.checkIn && original.checkOut === proposed.checkOut) {
      return "unchanged";
    }

    const result = await client.query(`
      INSERT INTO attendance_corrections (
        organization_id, employee_id, work_date, requested_by, original_status,
        original_check_in, original_check_out, requested_status, requested_check_in, requested_check_out, reason
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      ON CONFLICT (organization_id, employee_id, work_date) WHERE state = 'pending' DO NOTHING
    `, [access.id, employeeId, date, access.userId, original.status, original.checkIn,
      original.checkOut, proposed.status, proposed.checkIn, proposed.checkOut, proposed.reason]);
    return result.rowCount ? "submitted" : "pending";
  });
}

export async function reviewAttendanceCorrection(
  access: OrganizationAccess, id: string, decision: Exclude<CorrectionState, "pending">, note: string,
) {
  return correctionTransaction(access.id, async (client) => {
    const target = await client.query(`
      SELECT c.state
      FROM attendance_corrections c
      JOIN attendance_records a USING (organization_id, employee_id, work_date)
      JOIN staff_profiles p ON p.organization_id = c.organization_id AND p.employee_id = c.employee_id
      WHERE c.organization_id = $1 AND c.id = $2 AND p.manager_user_id = $3 AND c.requested_by <> $3
      FOR UPDATE OF a, p, c
    `, [access.id, id, access.userId]);

    if (!target.rowCount) return "forbidden";
    if (target.rows[0].state !== "pending") return "decided";

    await client.query(`
      UPDATE attendance_corrections SET state = $3, reviewed_by = $4,
          reviewed_at = clock_timestamp(), review_note = NULLIF($5, '')
      WHERE organization_id = $1 AND id = $2 AND state = 'pending'
    `, [access.id, id, decision, access.userId, note]);
    return "reviewed";
  });
}

export async function readCorrectionHistory(access: OrganizationAccess, employeeId: string, date?: string) {
  const { rows } = await getDatabase().query<Correction>(`
    SELECT ${correctionFields}
    FROM attendance_corrections c
    JOIN staff_profiles p USING (organization_id, employee_id)
    JOIN app_users employee ON employee.id = p.user_id
    LEFT JOIN app_users reviewer ON reviewer.id = c.reviewed_by
    WHERE c.organization_id = $1 AND c.employee_id = $2
      AND ($3::date IS NULL OR c.work_date = $3)
      AND (p.user_id = $4 OR p.manager_user_id = $4)
    ORDER BY c.id DESC
    LIMIT 30
  `, [access.id, employeeId, date ?? null, access.userId]);
  return rows;
}

export async function readManagerInbox(access: OrganizationAccess) {
  const { rows } = await getDatabase().query<Correction>(`
    SELECT ${correctionFields}
    FROM attendance_corrections c
    JOIN staff_profiles p USING (organization_id, employee_id)
    JOIN app_users employee ON employee.id = p.user_id
    LEFT JOIN app_users reviewer ON reviewer.id = c.reviewed_by
    WHERE c.organization_id = $1 AND p.manager_user_id = $2 AND c.requested_by <> $2
    ORDER BY (c.state = 'pending') DESC, c.id DESC
  `, [access.id, access.userId]);
  return rows;
}

export async function countPendingCorrections(access: OrganizationAccess) {
  const { rows } = await getDatabase().query<{ count: number }>(`
    SELECT count(*)::int AS count
    FROM attendance_corrections c
    JOIN staff_profiles p USING (organization_id, employee_id)
    WHERE c.organization_id = $1 AND p.manager_user_id = $2
      AND c.requested_by <> $2 AND c.state = 'pending'
  `, [access.id, access.userId]);
  return rows[0].count;
}
