import { parse } from "csv-parse/sync";

const columns = ["employee_id", "work_date", "status", "check_in", "check_out"];
export const maxFileBytes = 512 * 1024;
const maxRows = 2500;

export const attendanceLabels = {
  present: "Present",
  absent: "Absent",
  missing_checkout: "Missing checkout",
} as const;

export type AttendanceStatus = keyof typeof attendanceLabels;
export type AttendanceEntry = {
  employeeId: string;
  workDate: string;
  status: AttendanceStatus;
  checkIn: string | null;
  checkOut: string | null;
};
export type ImportRow = AttendanceEntry & { line: number };
export type ImportIssue = { line?: number; message: string };
type CsvRecord = { record: string[]; info: { lines: number } };

export function isAttendanceDate(value: string) {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value + "T00:00:00Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

export function isAttendanceTime(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function parseAttendanceCsv(bytes: Buffer): { rows: ImportRow[]; issues: ImportIssue[] } {
  let parsed: CsvRecord[];
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    parsed = parse(text, {
      info: true,
      skip_empty_lines: true,
      relax_column_count: true,
      trim: true,
      max_record_size: 1024,
    }) as unknown as CsvRecord[];
  } catch {
    return { rows: [], issues: [{ message: "Read the file as UTF-8 CSV. Check for invalid quotes or unusually long rows." }] };
  }

  const header = parsed.shift()?.record;
  if (header?.length !== columns.length || columns.some((column, index) => header[index] !== column)) {
    return { rows: [], issues: [{ message: "Use the column names and order shown in the sample CSV." }] };
  }
  if (parsed.length === 0 || parsed.length > maxRows) {
    return { rows: [], issues: [{ message: "Include between 1 and 2,500 attendance rows." }] };
  }

  const rows: ImportRow[] = [];
  const issues: ImportIssue[] = [];
  const seen = new Set<string>();
  for (const { record, info } of parsed) {
    const line = info.lines;
    if (record.length !== columns.length) {
      issues.push({ line, message: "Use five columns. Leave unavailable punches blank." });
      continue;
    }

    const [employeeId, workDate, status, checkIn, checkOut] = record;
    if (!employeeId || employeeId.length > 80) {
      issues.push({ line, message: "Enter a valid employee ID." });
    } else if (!isAttendanceDate(workDate)) {
      issues.push({ line, message: "Enter a calendar date in YYYY-MM-DD format." });
    } else if (status !== "present" && status !== "absent" && status !== "missing_checkout") {
      issues.push({ line, message: "Use present, absent or missing_checkout for status." });
    } else if (status === "present" && (!isAttendanceTime(checkIn) || !isAttendanceTime(checkOut) || checkIn >= checkOut)) {
      issues.push({ line, message: "Present days need two HH:MM punches, with checkout after check-in." });
    } else if (status === "absent" && (checkIn || checkOut)) {
      issues.push({ line, message: "Leave both punches blank for an absence." });
    } else if (status === "missing_checkout" && (!isAttendanceTime(checkIn) || checkOut)) {
      issues.push({ line, message: "Enter a check-in in HH:MM format and leave checkout blank." });
    } else {
      const key = JSON.stringify([employeeId, workDate]);
      if (seen.has(key)) {
        issues.push({ line, message: "This employee already has a row for this date in the file." });
      } else {
        seen.add(key);
        rows.push({ line, employeeId, workDate, status, checkIn: checkIn || null, checkOut: checkOut || null });
      }
    }
  }

  return { rows, issues };
}
