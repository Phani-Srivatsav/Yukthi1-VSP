# YuktiOne

Local development setup for the school attendance and payroll-review app. The [implementation plan](YuktiOne_Implementation_Plan.md) lists the build stages. The [sample workflow](fixtures/school-demo/README.md) defines the fictional school and expected attendance results.

## Install on a school host

Use the [school-hosted installation guide](deploy/customer/README.md) for the separate customer deployment. The app and PostgreSQL run on the school's host with campus HTTPS access. The instructions below are for local development and the fictional demo.

## Start locally on Windows

Use Node.js 22 or newer and PostgreSQL. Docker Desktop and the included Compose configuration are one way to run PostgreSQL.

1. Open PowerShell in the project folder and install dependencies with `npm.cmd ci`.
2. Run `Copy-Item .env.example .env.local` on first setup. Replace the database password in both places in the new file. Use a URL-safe password or percent-encode the password in `DATABASE_URL`. For an existing `.env.local`, add the three authentication settings from `.env.example`.
   - Set `BETTER_AUTH_URL=http://127.0.0.1:3000` and use that same address in your browser. If you run on a different port, update the URL.
   - Generate `BETTER_AUTH_SECRET` with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and paste the value into `.env.local`.
   - Set `DEMO_PASSWORD` to a local test password between 4 and 128 characters. All seven fictional accounts use this password in the demo.
3. With Docker running, run `docker compose --env-file .env.local up -d --wait postgres`. If you already have local PostgreSQL, create an empty database and set `DATABASE_URL` to that database instead. The database user needs permission to create tables.
4. Run `npm.cmd run db:migrate` and `npm.cmd run db:seed`.
5. Run `npm.cmd run dev` and open http://127.0.0.1:3000. Use **Sign in** and one of the sample accounts below.

| Email | Role and demo access |
|---|---|
| `ananya.rao@example.test` | Employee, Ananya's own profile |
| `ravi.kumar@example.test` | Employee, Ravi's own profile |
| `meera.sen@example.test` | Manager, Ananya's assigned manager |
| `kiran.shah@example.test` | Manager, Ravi's assigned manager |
| `asha.das@example.test` | HR administrator, school settings and staff assignments |
| `neha.iyer@example.test` | Payroll administrator, school staff directory |
| `dev.patel@example.test` | Payroll approver, approval workspace |

Demo credentials and the sample seed are for local development.

## Load the completed demo

With the local database migrated and seeded and the app running, use `npm.cmd run demo:load` to restore the November 2026 walkthrough. The command uses Playwright with Google Chrome. To use Microsoft Edge, set `$env:DEMO_BROWSER = 'msedge'` before running it.

The loader uses the same screens as the demo accounts. It imports the [sample attendance CSV](fixtures/school-demo/attendance_2026-11.csv), records Meera's approval of Ananya's corrected checkout, and has Neha submit and Dev lock the 39-payable-day summary. It also checks each role's access and the approved export. Run it again to check an already completed walkthrough.

Use the manual walkthroughs below if you want to demonstrate each step from a fresh seeded database.

## Try attendance import

1. Sign in as Asha Das and open **Import attendance**. Download the sample CSV or use `fixtures/school-demo/attendance_2026-11.csv`.
2. Choose the CSV and select **Preview import**. A fresh demo shows 40 rows ready to add and calls out Ananya's missing checkout. Fix any listed row errors in the source file and upload it again.
3. Select **Confirm import**. Open **View staff calendars** or sign in as Ananya and open **View my attendance**. Her calendar shows the missing checkout on 12 November 2026.
4. Re-import the same file to see 40 already recorded and zero added. When a row differs from an existing attendance record, the batch stays unconfirmed so the existing record is preserved.

The importer takes UTF-8 CSV files up to 512 KB and 2,500 data rows. This format supports same-day punches and the three statuses in the sample file.

## Try campus check-in and leave

- As Ananya or Ravi, open **My attendance** and select **Check in on campus**. The app records one self-reported arrival per school date using the school’s time zone. The check-in appears on the calendar and the day detail.
- Open **Leave requests**, choose the first and last dates, then send the request. Sign in as the assigned manager to approve or decline it. The employee sees the decision in their request history. Pending and approved leave appear on the attendance calendar, including across months.
- Campus check-ins and leave are separate calendar entries. Payroll still uses biometric imports and approved punch corrections. Leave balances, paid-leave rules, and location verification require separate school policy and setup.

## Manage people records

- HR can open **People records** to view school accounts and maintain work details. Managers see work details for their assigned staff. Payroll administrators can view the work directory.
- Every user can open their own profile from their name in the sidebar. Contact details, birth date, gender, address, photo URL and banking details are excluded from other users’ profile views. The account owner sees the account ending only.
- HR can record gross salary and bank details. Blank fields preserve saved values, and saved amounts and account numbers are omitted from other users’ screens. These fields are independent of the payroll summary and payslip calculations.

## Try a correction and approval

1. Confirm the sample attendance import or use the local preview if the sample is already loaded.
2. Sign in as `ananya.rao@example.test`. Open **View my attendance** and select the missing checkout on **12 November 2026**. Enter `16:00` as the checkout time, add a reason, and select **Send request**.
3. Sign out and sign in as `meera.sen@example.test`. Open **Correction requests** to compare the original and proposed punches. Choose **Approve**, **Decline**, or **Ask for clarification**. Declines and clarification requests require a note.
4. Return to Ananya's attendance. Approval shows the corrected day and preserves the original import in the day detail. A declined request keeps the current attendance. After clarification, Ananya can send a revised request and see the earlier decision in the history.

## Try payroll review and export

1. Run the migration and seed to load the November 2026 payroll period. Confirm the sample attendance import and sign in as `neha.iyer@example.test`. Open **Payroll review**.
2. Before Ananya's correction is approved, the draft shows 38 payable, 1 unpaid, and 1 unresolved day. Approving the correction changes it to 39 payable, 1 unpaid, and 0 unresolved days.
3. Select **Send for approval** after the attendance cutoff. Sign in as `dev.patel@example.test`, open **Payroll approvals**, and select **Approve and lock**. Preparers and approvers must be different users.
4. Download the approved CSV. If attendance changes later, payroll can prepare a new version. Previously approved versions remain available in **Version history**.

The demo period uses one shared Monday-to-Friday schedule with the fictional school holiday on 16 November. The export contains payable-day counts for review before salary calculation.

## Try sample payslips and salary queries

1. Sign in as `ananya.rao@example.test` and open **View my payslips → November 2026**. The sample shows ₹40,000.00 gross earnings, ₹2,500.00 in deductions, and ₹37,500.00 net pay. Ravi has his own sample payslip.
2. Under **Ask payroll about this payslip**, select an item and send a question. **My salary queries** shows it as **Awaiting payroll**. Each item can have one open query at a time.
3. Sign in as `neha.iyer@example.test`, open **Salary queries**, and select **Send reply and resolve** after entering a reply.
4. Sign back in as Ananya and reopen the payslip to see **Resolved** and the reply. Earlier queries remain visible.

The sample amounts come from `db/demo-payslips.sql`. They are fictional and independent of the approved attendance summary. Apply migrations and rerun the seed to add them to an existing local demo. This preserves existing payslips, queries, attendance records and payroll approvals.

## Add and invite employees

As an HR administrator, open **People records**. Search by name, employee ID, designation, or department. Use **Add employee** for one record, or **Import employees** to download the CSV template and preview a batch of up to 100 records. Use ISO dates such as `2026-12-22` and leave `manager_email` blank if a manager is unassigned. A flagged row prevents the entire batch from being saved.

Open a pending employee's record and select **Create invitation link**. Share the single-use link privately with the employee. It expires after seven days and generating a replacement invalidates the earlier link. The employee sets their password, then signs in with their work email. They appear in staff attendance and under their assigned manager once activated. Employees added through this feature stay outside the payable-days draft until payroll onboarding is implemented.

## Register a new school

School registration uses a single configured setup operator. Set `SCHOOL_SETUP_OPERATOR_EMAIL` in `.env.local` to the email of a trusted, existing verified account and restart the server. Leave the value empty to keep school registration unavailable.

Sign in as the operator and select **Register a school**. Enter the school name, address, time zone, and a new administrator's name, email, and initial password. Share the password privately. The new administrator can sign in and manage the new school's settings. School membership remains separate from the setup operator permission.

## Verify or reset

- Run `npm.cmd run typecheck` and `npm.cmd run build` to check the app.
- For a clean verification, install dependencies in a separate project copy. On this Windows demo, `Start-YuktiOne-Demo.cmd` uses an embedded PostgreSQL data folder under `node_modules`. Running `npm.cmd ci` in the presentation workspace can remove that folder.
- Give the test copy an empty local PostgreSQL database and its own `BETTER_AUTH_URL`, such as `http://127.0.0.1:3218`. Migrate, seed, and start Next.js on that same port. Use `npm.cmd run demo:load` for the attendance and payroll walkthrough, then use the payslip walkthrough above to verify salary queries.
- Migration and seed commands are safe to run again against the same local database. Existing staff assignments are preserved. Reseeding with a different `DEMO_PASSWORD` changes the fictional accounts' passwords and ends their existing sessions.
- To stop the database while keeping its data, run `docker compose --env-file .env.local down`.
- To erase the **disposable local Compose database** and start over, run `docker compose --env-file .env.local down -v`, then repeat steps 3 and 4. This deletes all records in that Compose database.
