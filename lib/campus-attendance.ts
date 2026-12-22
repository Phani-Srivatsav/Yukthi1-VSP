import "server-only";
import { getDatabase } from "./database";
import type { OrganizationAccess } from "./organizations";

export const leaveKinds = { personal: "Personal leave", sick: "Sick leave", other: "Other leave" } as const;
export const leaveStates = { pending: "Awaiting manager", approved: "Approved", declined: "Declined", withdrawn: "Withdrawn" } as const;

type LeaveKind = keyof typeof leaveKinds;
type LeaveState = keyof typeof leaveStates;
type LeaveDates = { startsOn: string; endsOn: string };
export type LeaveRequest = LeaveDates & {
  id: number;
  employeeId: string;
  employeeName: string;
  kind: LeaveKind;
  state: LeaveState;
  reason: string | null;
  createdAt: Date;
  reviewedAt: Date | null;
  reviewer: string | null;
  reviewNote: string | null;
};

export type AttendanceActivity = {
  workDate: string;
  checkedInAt: Date | null;
  leaveState: "pending" | "approved" | null;
};

export function schoolDate(timeZone: string, date = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone, dateStyle: "short" }).format(date);
}

export function campusTime(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-IN", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);
}

export async function recordCampusCheckIn(access: OrganizationAccess) {
  if (!access.roles.includes("employee")) return;
  const { rows: [staff] } = await getDatabase().query<{ employeeId: string; workDate: string }>(`
    WITH staff AS (
      SELECT s.organization_id, s.employee_id, now() AS checked_in_at,
             (now() AT TIME ZONE o.time_zone)::date AS work_date
      FROM staff_profiles s JOIN organizations o ON o.id = s.organization_id
      WHERE s.organization_id = $1 AND s.user_id = $2
    ), recorded AS (
      INSERT INTO campus_check_ins (organization_id, employee_id, work_date, checked_in_at)
      SELECT organization_id, employee_id, work_date, checked_in_at FROM staff
      ON CONFLICT (organization_id, employee_id, work_date) DO NOTHING
    )
    SELECT employee_id AS "employeeId", work_date::text AS "workDate" FROM staff
  `, [access.id, access.userId]);
  return staff;
}

export async function readAttendanceActivity(access: OrganizationAccess, employeeId: string, from: string, to: string) {
  const { rows } = await getDatabase().query<AttendanceActivity>(`
    WITH staff AS (
      SELECT organization_id, employee_id FROM staff_profiles
      WHERE organization_id = $1 AND employee_id = $2 AND ($6::boolean OR
        ($7::boolean AND manager_user_id = $5) OR ($8::boolean AND user_id = $5))
    ), check_ins AS (
      SELECT c.work_date, c.checked_in_at FROM campus_check_ins c JOIN staff USING (organization_id, employee_id)
      WHERE c.work_date BETWEEN $3::date AND $4::date
    ), leave_days AS (
      SELECT day.work_date, l.state FROM leave_requests l JOIN staff USING (organization_id, employee_id)
      CROSS JOIN LATERAL attendance_workdays(l.organization_id, l.employee_id,
        greatest(l.starts_on, $3::date), least(l.ends_on, $4::date)) day
      WHERE l.state IN ('pending', 'approved') AND l.withdrawn_at IS NULL
        AND l.starts_on <= $4::date AND l.ends_on >= $3::date
    )
    SELECT work_date::text AS "workDate", checked_in_at AS "checkedInAt", state AS "leaveState"
    FROM check_ins FULL JOIN leave_days USING (work_date)
    ORDER BY work_date
  `, [access.id, employeeId, from, to, access.userId,
    access.roles.includes("hr_admin") || access.roles.includes("payroll_admin"),
    access.roles.includes("manager"), access.roles.includes("employee")]);
  return rows;
}

export async function readLeaveRequests(access: OrganizationAccess, view: "mine" | "team") {
  const own = view === "mine";
  if (!access.roles.includes(own ? "employee" : "manager")) return [];
  const { rows } = await getDatabase().query<LeaveRequest>(`
    SELECT l.id, l.employee_id AS "employeeId", u.display_name AS "employeeName", l.starts_on::text AS "startsOn",
           l.ends_on::text AS "endsOn", l.kind, l.reason, CASE WHEN l.withdrawn_at IS NOT NULL THEN 'withdrawn' ELSE l.state END AS state,
           l.created_at AS "createdAt", l.reviewed_at AS "reviewedAt",
           reviewer.display_name AS reviewer, l.review_note AS "reviewNote"
    FROM leave_requests l
    JOIN staff_profiles s USING (organization_id, employee_id)
    JOIN app_users u ON u.id = l.requested_by
    LEFT JOIN app_users reviewer ON reviewer.id = l.reviewed_by
    WHERE l.organization_id = $1
      AND CASE WHEN $3::boolean THEN s.user_id = $2 AND l.requested_by = $2
          ELSE s.manager_user_id = $2 AND l.requested_by <> $2 END
    ORDER BY (l.state = 'pending' AND l.withdrawn_at IS NULL) DESC, l.created_at DESC, l.id DESC
  `, [access.id, access.userId, own]);
  return rows;
}

export async function readLeaveBalances(access: OrganizationAccess, year: number) {
  if (!access.roles.includes("employee")) return [];
  const { rows } = await getDatabase().query<{ kind: LeaveKind; allowance: number | null; approved: number; pending: number }>(`
    SELECT policy.kind, policy.allowance, count(d.work_date) FILTER (WHERE l.state = 'approved')::integer AS approved,
           count(d.work_date) FILTER (WHERE l.state = 'pending')::integer AS pending
    FROM staff_profiles s LEFT JOIN school_attendance_settings settings ON settings.organization_id = s.organization_id
    CROSS JOIN LATERAL (VALUES ('personal', settings.personal_days), ('sick', settings.sick_days), ('other', settings.other_days)) policy(kind, allowance)
    LEFT JOIN leave_requests l ON (l.organization_id, l.employee_id, l.kind) = (s.organization_id, s.employee_id, policy.kind)
      AND l.requested_by = $2 AND l.state IN ('approved', 'pending') AND l.withdrawn_at IS NULL
      AND l.starts_on <= make_date($3, 12, 31) AND l.ends_on >= make_date($3, 1, 1)
    LEFT JOIN LATERAL attendance_workdays(l.organization_id, l.employee_id,
      greatest(l.starts_on, make_date($3, 1, 1)), least(l.ends_on, make_date($3, 12, 31))) d ON l.id IS NOT NULL
    WHERE s.organization_id = $1 AND s.user_id = $2
    GROUP BY policy.kind, policy.allowance ORDER BY array_position(ARRAY['personal', 'sick', 'other'], policy.kind)
  `, [access.id, access.userId, year]);
  return rows;
}

export async function createLeaveRequest(access: OrganizationAccess, dates: LeaveDates, kind: LeaveKind, reason: string) {
  if (!access.roles.includes("employee")) return "forbidden";
  const tx = await getDatabase().connect();
  try {
    await tx.query("BEGIN");
    const { rows: [staff] } = await tx.query<{ employee_id: string; manager_user_id: number | null }>(`
      SELECT employee_id, manager_user_id FROM staff_profiles WHERE organization_id = $1 AND user_id = $2 FOR UPDATE
    `, [access.id, access.userId]);
    if (!staff?.manager_user_id) {
      await tx.query("ROLLBACK");
      return staff ? "unassigned" : "forbidden";
    }
    const { rows: [capacity] } = await tx.query<{ days: number; exceeds: boolean }>(`
      WITH new_days AS (
        SELECT extract(year FROM work_date)::integer AS year, count(*)::integer AS days
        FROM attendance_workdays($1, $2, $3, $4) GROUP BY 1
      )
      SELECT COALESCE(sum(n.days), 0)::integer AS days,
             COALESCE(bool_or(n.days + used.days > CASE $5 WHEN 'personal' THEN p.personal_days
               WHEN 'sick' THEN p.sick_days ELSE p.other_days END), false) AS exceeds
      FROM new_days n LEFT JOIN school_attendance_settings p ON p.organization_id = $1
      CROSS JOIN LATERAL (
        SELECT count(*) AS days
        FROM leave_requests l
        CROSS JOIN LATERAL attendance_workdays(l.organization_id, l.employee_id,
          greatest(l.starts_on, make_date(n.year, 1, 1)), least(l.ends_on, make_date(n.year, 12, 31))) d
        WHERE l.organization_id = $1 AND l.employee_id = $2 AND l.kind = $5
          AND l.state IN ('approved', 'pending') AND l.withdrawn_at IS NULL
          AND l.starts_on <= make_date(n.year, 12, 31) AND l.ends_on >= make_date(n.year, 1, 1)
      ) used
    `, [access.id, staff.employee_id, dates.startsOn, dates.endsOn, kind]);
    if (!capacity.days || capacity.exceeds) {
      await tx.query("ROLLBACK");
      return !capacity.days ? "no-workdays" : "allowance";
    }
    const result = await tx.query(`
      INSERT INTO leave_requests (organization_id, employee_id, requested_by, starts_on, ends_on, kind, reason)
      SELECT $1, $2, $3, $4, $5, $6, NULLIF($7, '')
      WHERE NOT EXISTS (
        SELECT 1 FROM leave_requests WHERE organization_id = $1 AND employee_id = $2
          AND state IN ('pending', 'approved') AND withdrawn_at IS NULL AND starts_on <= $5::date AND ends_on >= $4::date
      )
    `, [access.id, staff.employee_id, access.userId, dates.startsOn, dates.endsOn, kind, reason]);
    await tx.query("COMMIT");
    return result.rowCount ? "sent" : "overlap";
  } catch (error) {
    await tx.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    tx.release();
  }
}

export async function reviewLeaveRequest(access: OrganizationAccess, id: number, state: "approved" | "declined", note: string) {
  if (!access.roles.includes("manager")) return false;
  const result = await getDatabase().query(`
    UPDATE leave_requests l SET state = $4, reviewed_by = $3, reviewed_at = now(), review_note = NULLIF($5, '')
    FROM staff_profiles s
    WHERE l.organization_id = $1 AND l.id = $2 AND l.state = 'pending' AND l.withdrawn_at IS NULL AND l.requested_by <> $3
      AND (s.organization_id, s.employee_id) = (l.organization_id, l.employee_id) AND s.manager_user_id = $3
  `, [access.id, id, access.userId, state, note]);
  return result.rowCount === 1;
}

export async function withdrawLeaveRequest(access: OrganizationAccess, id: number) {
  if (!access.roles.includes("employee")) return false;
  const result = await getDatabase().query(`
    UPDATE leave_requests l SET withdrawn_at = now()
    FROM staff_profiles s
    WHERE l.organization_id = $1 AND l.id = $2 AND l.requested_by = $3 AND l.state = 'pending'
      AND l.withdrawn_at IS NULL AND (s.organization_id, s.employee_id) = (l.organization_id, l.employee_id) AND s.user_id = $3
  `, [access.id, id, access.userId]);
  return result.rowCount === 1;
}
