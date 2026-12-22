# YuktiOne sample school workflow

This fictional fixture implements Step 1 of the YuktiOne implementation plan. Use it to build the attendance import, employee correction, manager approval, and payroll review screens. The CSVs contain synthetic attendance and expected payable-day counts.

## School and staff setup

**Organisation:** Demo School, a fictional single-campus school.

| Staff ID | Staff member | Role at the school | Assigned manager |
|---|---|---|---|
| DEMO-001 | Ananya Rao | Teacher | Meera Sen, principal (`DEMO-MGR-01`) |
| DEMO-002 | Ravi Kumar | Facilities assistant | Kiran Shah, operations manager (`DEMO-MGR-02`) |

Asha Das is the HR administrator who imports attendance. Neha Iyer prepares the payroll summary. Dev Patel is the separate payroll approver. Use fictional accounts for these roles when setting up authentication.

## Demo attendance policy

- **Period:** 1–30 November 2026, using the Asia/Kolkata time zone.
- **Working calendar:** Monday through Friday, with 16 November designated as a fictional school holiday. There are 20 scheduled workdays per employee. Weekends and the holiday are outside the totals in this fixture.
- **Attendance cutoff:** 30 November 2026, 6:00 p.m. IST. Approved corrections before cutoff are reflected in that period's draft. After cutoff an unresolved record goes to payroll review. An approved payroll summary uses the snapshot from approval, and subsequent corrections require a recorded adjustment or a new approved version.
- **Payable days:** A present working day counts as one payable day. An absent working day in this fixture counts as one unpaid day. A missing checkout is unresolved, with its own count, pending review. It stays actionable in the accountant's queue. This walkthrough resolves it before the summary is approved.
- **Scope of totals:** The CSV reports days only. Salary calculation rules and money amounts require a verified payroll source.

## Attendance import contract

File: [attendance_2026-11.csv](attendance_2026-11.csv).

| Column | Format |
|---|---|
| `employee_id` | Staff ID from the school directory. |
| `work_date` | Local date as YYYY-MM-DD. |
| `status` | `present`, `absent`, or `missing_checkout`. |
| `check_in` | Local time as HH:MM when known. |
| `check_out` | Local time as HH:MM when known. |

One row per employee and scheduled workday, 40 rows total. A present row has both punches, a missing-checkout row has the check-in only, and an absent row has neither. For the import preview, show unknown staff IDs, invalid dates, and inconsistent punch fields by row. Identify attendance by school, employee and work date. Re-importing the same records should preserve one record per day and keep any approved correction.

## Walkthrough and expected outcomes

1. **HR imports attendance.** Asha reviews the preview, confirms 40 rows, and sees one missing checkout affecting payroll review. Ravi's confirmed absence is visible as an unpaid day under the demo rules.
2. **Employee requests a correction.** Ananya opens 12 November from her attendance calendar. She sees a 09:00 check-in and **Missing checkout**. On 13 November at 10:00 IST she requests a 16:00 checkout and gives the reason “I worked my scheduled shift and missed the checkout punch.” Her request shows **Awaiting manager**.
3. **Assigned manager approves.** Meera reviews the original record and requested time, then approves at 11:00 IST on 13 November. The record becomes **Present**, with a 16:00 checkout, and the decision is visible to Ananya. Preserve the original punch and decision history. Kiran can review Ravi's records and requests within his assigned scope.
4. **Payroll checks the summary.** Neha sees Ananya move from 19 payable days and one unresolved day to 20 payable days and zero unresolved days. Ravi stays at 19 payable days and one unpaid day. The payable-days total moves from 38 to 39. Use [expected_payable_days_2026-11.csv](expected_payable_days_2026-11.csv) as the expected comparison.
5. **Separate reviewer approves.** Dev reviews the revised summary, approves it after the cutoff, and locks the period summary. The approved export contains the two employee rows from the `after_approval` fixture state.

Before the correction, “payable” is the count of days confirmed so far. “Unresolved” is shown separately. For each employee, payable + unpaid + unresolved equals scheduled workdays.

## Discovery status

The workspace contained the product blueprint and implementation plan at the start of Step 1. Existing Vaspire payroll-engine code, verified calculation cases and approved historical payroll results were unavailable in the workspace. A future pilot still needs a school-approved sample export, calendar, cutoff and policy. The fixture lets development proceed locally in the meantime.

